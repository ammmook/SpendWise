package routes

import (
	"context"
	"encoding/json"
	"fmt"
	"net/http"
	"net/http/httptest"
	"os"
	"strings"
	"sync"
	"sync/atomic"
	"testing"
	"time"

	"github.com/google/uuid"
	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/xuri/excelize/v2"

	"mukky/server/internal/config"
	"mukky/server/internal/controllers"
	"mukky/server/internal/database"
	"mukky/server/internal/models"
)

// These tests run the real SQL. They need a throwaway Postgres on this machine:
//   TEST_DATABASE_URL=postgres://postgres@127.0.0.1:5432/postgres go test ./internal/routes
// Without it they are skipped.

type apiCat struct {
	ID, Key, Name, Kind, Icon string
	Custom, Edited            bool
}
type apiTx struct {
	ID, Title string
	Amount    float64
	Category  apiCat
}
type apiRule struct{ ID, CategoryID string }

type testAPI struct {
	t    *testing.T
	h    http.Handler
	pool *pgxpool.Pool
}

func newTestAPI(t *testing.T) *testAPI {
	t.Helper()
	url := os.Getenv("TEST_DATABASE_URL")
	if url == "" {
		t.Skip("TEST_DATABASE_URL is not set")
	}
	ctx := context.Background()
	pool, err := database.Connect(ctx, url)
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(pool.Close)
	if h := pool.Config().ConnConfig.Host; h != "127.0.0.1" && h != "localhost" {
		t.Fatalf("refusing to test against %s: use a database on this machine", h)
	}
	// the part of Supabase the migrations lean on
	if _, err := pool.Exec(ctx, `create schema if not exists auth`); err != nil {
		t.Fatal(err)
	}
	if _, err := pool.Exec(ctx, `create table if not exists auth.users (id uuid primary key, email text, raw_user_meta_data jsonb)`); err != nil {
		t.Fatal(err)
	}
	for range 2 { // the server applies them on every start
		if err := database.Migrate(ctx, pool); err != nil {
			t.Fatal(err)
		}
	}
	ctl := controllers.New(models.NewStore(pool))
	ctl.Now = func() time.Time { return time.Date(2026, 12, 9, 12, 0, 0, 0, models.Bangkok) }
	h, err := Setup(config.Config{Env: "development", AllowedOrigins: []string{"http://localhost:5173"}}, ctl)
	if err != nil {
		t.Fatal(err)
	}
	return &testAPI{t, h, pool}
}

// user signs up a new person; everything of theirs is removed after the test.
func (a *testAPI) user() string {
	a.t.Helper()
	id := uuid.NewString()
	if _, err := a.pool.Exec(context.Background(), `insert into auth.users (id, email) values ($1, 'test@example.com')`, id); err != nil {
		a.t.Fatal(err)
	}
	a.t.Cleanup(func() {
		if _, err := a.pool.Exec(context.Background(), `delete from auth.users where id=$1`, id); err != nil {
			a.t.Error(err)
		}
	})
	return id
}

func (a *testAPI) do(user, method, path, body string) *httptest.ResponseRecorder {
	req := httptest.NewRequest(method, "/api/v1"+path, strings.NewReader(body))
	req.Header.Set("Content-Type", "application/json")
	req.Header.Set("Authorization", "Bearer dev-"+user)
	w := httptest.NewRecorder()
	a.h.ServeHTTP(w, req)
	return w
}

func call[T any](a *testAPI, user, method, path, body string, want int) T {
	a.t.Helper()
	w := a.do(user, method, path, body)
	if w.Code != want {
		a.t.Fatalf("%s %s %s = %d, want %d: %s", method, path, body, w.Code, want, w.Body)
	}
	var out T
	if w.Body.Len() > 0 {
		if err := json.Unmarshal(w.Body.Bytes(), &out); err != nil {
			a.t.Fatal(err)
		}
	}
	return out
}

func (a *testAPI) cats(user string) []apiCat {
	a.t.Helper()
	return call[struct{ Items []apiCat }](a, user, "GET", "/categories", "", 200).Items
}

func (a *testAPI) byKey(user, key string) apiCat {
	a.t.Helper()
	for _, c := range a.cats(user) {
		if c.Key == key {
			return c
		}
	}
	a.t.Fatalf("no category with key %s", key)
	return apiCat{}
}

func (a *testAPI) create(user, name, kind string) apiCat {
	a.t.Helper()
	return call[apiCat](a, user, "POST", "/categories", fmt.Sprintf(`{"name":%q,"kind":%q,"icon":"cat"}`, name, kind), 201)
}

func (a *testAPI) spend(user, cat string, baht int, title string) apiTx {
	a.t.Helper()
	return call[apiTx](a, user, "POST", "/transactions", fmt.Sprintf(`{"categoryId":%q,"kind":"expense","amount":%d,"title":%q,"date":"2026-12-08"}`, cat, baht, title), 201)
}

func (a *testAPI) defaults() string {
	a.t.Helper()
	var s string
	if err := a.pool.QueryRow(context.Background(), `select jsonb_agg(c order by key)::text from money_categories c where user_id is null`).Scan(&s); err != nil {
		a.t.Fatal(err)
	}
	return s
}

func TestCategoryChangesStayPrivateAndReset(t *testing.T) {
	a := newTestAPI(t)
	ann, bob := a.user(), a.user()
	before := a.defaults()

	food := a.byKey(ann, "food")
	if len(a.cats(ann)) != 12 || food.Name != "อาหาร" || food.Icon != "food" || food.Custom || food.Edited {
		t.Fatalf("a new user should see the 12 defaults, food = %+v", food)
	}
	got := call[apiCat](a, ann, "PATCH", "/categories/"+food.ID, `{"name":"  ของกิน ","icon":"coffee"}`, 200)
	if got != (apiCat{ID: food.ID, Key: "food", Name: "ของกิน", Kind: "expense", Icon: "coffee", Edited: true}) {
		t.Fatalf("edited = %+v", got)
	}
	// a second edit of one field keeps the other
	if got = call[apiCat](a, ann, "PATCH", "/categories/"+food.ID, `{"icon":"cake"}`, 200); got.Name != "ของกิน" || got.Icon != "cake" {
		t.Fatalf("second edit = %+v", got)
	}
	if other := a.byKey(bob, "food"); other != food {
		t.Errorf("another user sees the change: %+v", other)
	}
	if got = call[apiCat](a, ann, "POST", "/categories/"+food.ID+"/reset", "", 200); got != food {
		t.Errorf("reset = %+v, want %+v", got, food)
	}
	// typing the default back is the same as a reset
	call[apiCat](a, ann, "PATCH", "/categories/"+food.ID, `{"name":"ของกิน"}`, 200)
	if got = call[apiCat](a, ann, "PATCH", "/categories/"+food.ID, `{"name":"อาหาร"}`, 200); got != food {
		t.Errorf("default typed back = %+v", got)
	}
	a.do(ann, "DELETE", "/categories/"+food.ID, "")
	if after := a.defaults(); after != before {
		t.Errorf("the shared defaults changed:\n%s\n%s", before, after)
	}
}

func TestRenamedCategoryShowsEverywhere(t *testing.T) {
	a := newTestAPI(t)
	ann, bob := a.user(), a.user()
	food, saving := a.byKey(ann, "food"), a.byKey(ann, "saving")
	a.spend(ann, food.ID, 90, "มื้อเที่ยง") // recorded before the rename
	a.spend(ann, saving.ID, 500, "")
	a.spend(bob, food.ID, 10, "")
	call[apiCat](a, ann, "PATCH", "/categories/"+food.ID, `{"name":"ของกิน","icon":"coffee"}`, 200)
	call[apiCat](a, ann, "PATCH", "/categories/"+saving.ID, `{"name":"กองทุนแมว"}`, 200)

	type list struct{ Items []apiTx }
	hits := call[list](a, ann, "GET", "/transactions?month=2026-12&q=%E0%B8%82%E0%B8%AD%E0%B8%87%E0%B8%81%E0%B8%B4%E0%B8%99", "", 200).Items // q=ของกิน
	if len(hits) != 1 || hits[0].Category.Name != "ของกิน" || hits[0].Category.Icon != "coffee" {
		t.Errorf("search by the new name = %+v", hits)
	}
	if bobs := call[list](a, bob, "GET", "/transactions?month=2026-12", "", 200).Items; bobs[0].Category.Name != "อาหาร" || bobs[0].Category.Icon != "food" {
		t.Errorf("bob's entry = %+v", bobs[0])
	}
	sum := call[struct {
		Savings    float64
		ByCategory []struct{ Category apiCat }
	}](a, ann, "GET", "/summary?month=2026-12", "", 200)
	if sum.Savings != 500 || sum.ByCategory[0].Category.Name != "กองทุนแมว" || sum.ByCategory[1].Category.Icon != "coffee" {
		t.Errorf("summary = %+v", sum)
	}
	if day := call[struct{ FoodAvgPerDay float64 }](a, ann, "GET", "/days/2026-12-09", "", 200); day.FoodAvgPerDay != 10 { // 90 over 9 days
		t.Errorf("food average = %v", day.FoodAvgPerDay)
	}
	f, err := excelize.OpenReader(a.do(ann, "GET", "/export?month=2026-12", "").Body)
	if err != nil {
		t.Fatal(err)
	}
	rows, _ := f.GetRows("รายการ")
	if s := fmt.Sprint(rows); !strings.Contains(s, "ของกิน") || strings.Contains(s, "อาหาร") {
		t.Errorf("export = %s", s)
	}
}

func TestOwnCategoryBelongsToOneUser(t *testing.T) {
	a := newTestAPI(t)
	ann, bob := a.user(), a.user()
	pet := a.create(ann, "ค่าแมว", "expense")
	if !pet.Custom || pet.Edited || pet.Icon != "cat" || !strings.HasPrefix(pet.Key, "c_") {
		t.Fatalf("created = %+v", pet)
	}
	if len(a.cats(ann)) != 13 || len(a.cats(bob)) != 12 {
		t.Errorf("ann sees %d, bob sees %d", len(a.cats(ann)), len(a.cats(bob)))
	}
	if got := call[apiCat](a, ann, "PATCH", "/categories/"+pet.ID, `{"name":"น้องเหมียว"}`, 200); got.Name != "น้องเหมียว" || got.Icon != "cat" || got.Edited {
		t.Errorf("renamed = %+v", got)
	}
	for _, r := range [][3]string{
		{"PATCH", "/categories/" + pet.ID, `{"name":"x"}`},
		{"DELETE", "/categories/" + pet.ID, ""},
		{"POST", "/categories/" + pet.ID + "/reset", ""},
	} {
		if w := a.do(bob, r[0], r[1], r[2]); w.Code != 404 {
			t.Errorf("bob %s = %d, want 404", r[0], w.Code)
		}
	}
	if w := a.do(bob, "POST", "/transactions", `{"categoryId":"`+pet.ID+`","kind":"expense","amount":1,"title":"","date":"2026-12-08"}`); w.Code != 400 {
		t.Errorf("bob spending in ann's category = %d, want 400", w.Code)
	}
	bobs := a.create(bob, "ของบ๊อบ", "expense")
	if w := a.do(bob, "DELETE", "/categories/"+bobs.ID+"?moveTo="+pet.ID, ""); w.Code != 400 {
		t.Errorf("moving entries into ann's category = %d, want 400", w.Code)
	}
}

func TestCategoryNameRules(t *testing.T) {
	a := newTestAPI(t)
	ann := a.user()
	food := a.byKey(ann, "food")
	a.create(ann, "Pets", "expense")
	post := func(name, kind string) int {
		return a.do(ann, "POST", "/categories", fmt.Sprintf(`{"name":%q,"kind":%q,"icon":"cat"}`, name, kind)).Code
	}
	if c := post("pets ", "expense"); c != 409 {
		t.Errorf("same name in other letters = %d, want 409", c)
	}
	if c := post("อาหาร", "expense"); c != 409 {
		t.Errorf("name of a default = %d, want 409", c)
	}
	if c := post("Pets", "income"); c != 201 {
		t.Errorf("same name, other kind = %d, want 201", c)
	}
	if w := a.do(ann, "PATCH", "/categories/"+food.ID, `{"name":"PETS"}`); w.Code != 409 || !strings.Contains(w.Body.String(), "duplicate_name") {
		t.Errorf("renaming onto a taken name = %d %s", w.Code, w.Body)
	}
	for _, b := range []string{`{}`, `{"name":" "}`, `{"icon":"../x"}`} {
		if c := a.do(ann, "PATCH", "/categories/"+food.ID, b).Code; c != 400 {
			t.Errorf("PATCH %s = %d, want 400", b, c)
		}
	}
	// a freed default name can be taken, and resetting the default still works
	call[apiCat](a, ann, "PATCH", "/categories/"+food.ID, `{"name":"ของกิน"}`, 200)
	a.create(ann, "อาหาร", "expense")
	if got := call[apiCat](a, ann, "POST", "/categories/"+food.ID+"/reset", "", 200); got.Name != "อาหาร" {
		t.Errorf("reset = %+v", got)
	}
}

func TestCategoryChecksHoldForParallelRequests(t *testing.T) {
	a := newTestAPI(t)
	ann := a.user()
	// 20 requests released at the same moment; returns how many were accepted
	burst := func(name func(i int) string) int {
		var wg sync.WaitGroup
		var ok atomic.Int32
		start := make(chan struct{})
		for i := range 20 {
			wg.Go(func() {
				<-start
				if a.do(ann, "POST", "/categories", fmt.Sprintf(`{"name":%q,"kind":"expense","icon":"cat"}`, name(i))).Code == 201 {
					ok.Add(1)
				}
			})
		}
		close(start)
		wg.Wait()
		return int(ok.Load())
	}
	for round := range 5 {
		if n := burst(func(int) string { return fmt.Sprintf("same %d", round) }); n != 1 {
			t.Errorf("round %d: the same name was accepted %d times", round, n)
		}
	}
	for i := len(a.cats(ann)) - 12; i < models.MaxCustomCategories-1; i++ {
		a.create(ann, fmt.Sprintf("fill %d", i), "expense")
	}
	if n := burst(func(i int) string { return fmt.Sprintf("last %d", i) }); n != 1 {
		t.Errorf("%d categories fitted in the last free place", n)
	}
}

func TestDeleteCategoryMovesItsEntries(t *testing.T) {
	a := newTestAPI(t)
	ann := a.user()
	pet, other := a.create(ann, "ค่าแมว", "expense"), a.byKey(ann, "other")
	a.spend(ann, pet.ID, 120, "ทราย")
	call[apiRule](a, ann, "POST", "/recurring", `{"kind":"expense","categoryId":"`+pet.ID+`","amount":300,"title":"อาหารเม็ด","day":20,"active":true}`, 201)

	if w := a.do(ann, "DELETE", "/categories/"+pet.ID, ""); w.Code != 409 || !strings.Contains(w.Body.String(), "in_use") {
		t.Fatalf("deleting a used category = %d %s", w.Code, w.Body)
	}
	for what, to := range map[string]string{"itself": pet.ID, "an income category": a.byKey(ann, "side").ID, "nothing real": "nope"} {
		if w := a.do(ann, "DELETE", "/categories/"+pet.ID+"?moveTo="+to, ""); w.Code != 400 {
			t.Errorf("moving to %s = %d, want 400", what, w.Code)
		}
	}
	call[any](a, ann, "DELETE", "/categories/"+pet.ID+"?moveTo="+other.ID, "", 204)

	txs := call[struct{ Items []apiTx }](a, ann, "GET", "/transactions?month=2026-12", "", 200).Items
	if len(txs) != 1 || txs[0].Category.ID != other.ID || txs[0].Amount != 120 || txs[0].Title != "ทราย" {
		t.Errorf("transactions after = %+v", txs)
	}
	rules := call[struct{ Items []apiRule }](a, ann, "GET", "/recurring", "", 200).Items
	if len(rules) != 1 || rules[0].CategoryID != other.ID {
		t.Errorf("rules after = %+v", rules)
	}
	if len(a.cats(ann)) != 12 {
		t.Error("the category is still listed")
	}
	call[any](a, ann, "DELETE", "/categories/"+a.create(ann, "ว่าง", "expense").ID, "", 204) // unused: no moveTo needed
	if w := a.do(ann, "DELETE", "/categories/"+other.ID, ""); w.Code != 404 {
		t.Errorf("deleting a default = %d, want 404", w.Code)
	}
}
