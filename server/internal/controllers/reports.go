package controllers

import (
	"fmt"
	"net/http"

	"github.com/gin-gonic/gin"
	"github.com/xuri/excelize/v2"

	"mukky/server/internal/middleware"
	"mukky/server/internal/models"
	"mukky/server/internal/views"
)

func (c *Controller) Categories(g *gin.Context) {
	cs, err := c.Store.ListCategories(g, middleware.UserID(g))
	if err != nil {
		fail(g, err)
		return
	}
	g.JSON(http.StatusOK, gin.H{"items": views.Categories(cs)})
}

func (c *Controller) Summary(g *gin.Context) {
	y, m, err := parseMonth(g.Query("month"), c.today())
	if err != nil {
		bad(g, "เดือนไม่ถูกต้อง (ใช้รูปแบบ YYYY-MM)")
		return
	}
	s, err := c.Store.MonthSummary(g, middleware.UserID(g), y, m, c.today())
	if err != nil {
		fail(g, err)
		return
	}
	g.JSON(http.StatusOK, views.MonthSummaryOf(s))
}

func (c *Controller) Day(g *gin.Context) {
	d, err := parseDate(g.Param("date"))
	if err != nil {
		bad(g, "วันที่ไม่ถูกต้อง")
		return
	}
	v, err := c.Store.Day(g, middleware.UserID(g), d, c.today())
	if err != nil {
		fail(g, err)
		return
	}
	g.JSON(http.StatusOK, views.DayOf(v))
}

// Export streams a month as an .xlsx file ("ส่งออก Excel" on the profile screen).
func (c *Controller) Export(g *gin.Context) {
	y, m, err := parseMonth(g.Query("month"), c.today())
	if err != nil {
		bad(g, "เดือนไม่ถูกต้อง (ใช้รูปแบบ YYYY-MM)")
		return
	}
	from, to := models.MonthRange(y, m)
	items, err := c.Store.ListTransactions(g, middleware.UserID(g), models.TxFilter{From: from, To: to})
	if err != nil {
		fail(g, err)
		return
	}
	f := excelize.NewFile()
	defer f.Close()
	sheet := "รายการ"
	_ = f.SetSheetName("Sheet1", sheet)
	_ = f.SetSheetRow(sheet, "A1", &[]any{"วันที่", "ประเภท", "หมวดหมู่", "ชื่อรายการ", "จำนวนเงิน (บาท)", "ภาษีที่ถูกหัก"})
	for i, t := range items {
		kind := "รายจ่าย"
		amt := -t.Amount.Baht()
		if t.Kind == models.KindIncome {
			kind, amt = "รายรับ", t.Amount.Baht()
		}
		_ = f.SetSheetRow(sheet, fmt.Sprintf("A%d", i+2), &[]any{t.Date.Format("2006-01-02"), kind, t.Category, t.Title, amt, t.TaxWithheld.Baht()})
	}
	_ = f.SetColWidth(sheet, "A", "F", 18)
	name := fmt.Sprintf("mukky-money-%04d-%02d.xlsx", y, int(m))
	g.Header("Content-Disposition", `attachment; filename="`+name+`"`)
	g.Header("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet")
	if err := f.Write(g.Writer); err != nil {
		_ = g.Error(err)
	}
}
