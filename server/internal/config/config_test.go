package config

import (
	"os"
	"path/filepath"
	"testing"
)

func TestLoadFile(t *testing.T) {
	p := filepath.Join(t.TempDir(), ".env")
	os.WriteFile(p, []byte("# c\nMK_A=http://x:5173 # dev\nMK_B=\"a # b\"\nexport MK_C=c\nMK_D=keep\n"), 0o600)
	t.Setenv("MK_D", "real")
	for _, k := range []string{"MK_A", "MK_B", "MK_C"} {
		t.Setenv(k, "")
		os.Unsetenv(k)
	}
	loadFile(p)
	want := map[string]string{"MK_A": "http://x:5173", "MK_B": "a # b", "MK_C": "c", "MK_D": "real"}
	for k, v := range want {
		if got := os.Getenv(k); got != v {
			t.Errorf("%s = %q, want %q", k, got, v)
		}
	}
}

func TestLoadAISettings(t *testing.T) {
	t.Setenv("AI_PROVIDER", "")
	t.Setenv("AI_MODEL", "")
	t.Setenv("GEMINI_API_KEY", "")
	c := Load()
	if c.AIProvider != "" || c.GeminiAPIKey != "" || c.AIModel != DefaultAIModel {
		t.Fatalf("defaults: %+v", c)
	}
	t.Setenv("AI_PROVIDER", "gemini")
	t.Setenv("AI_MODEL", "m")
	t.Setenv("GEMINI_API_KEY", "k")
	c = Load()
	if c.AIProvider != "gemini" || c.AIModel != "m" || c.GeminiAPIKey != "k" {
		t.Fatalf("from env: %+v", c)
	}
}

func TestEnvDefaultsToProduction(t *testing.T) {
	t.Setenv("APP_ENV", "")
	os.Unsetenv("APP_ENV")
	if c := Load(); c.IsDev() {
		t.Fatal("APP_ENV unset must not enable the dev login bypass")
	}
}

func TestAllowedOriginsAreTrimmed(t *testing.T) {
	t.Setenv("ALLOWED_ORIGINS", "https://a.app, https://b.app ")
	got := Load().AllowedOrigins
	if len(got) != 2 || got[0] != "https://a.app" || got[1] != "https://b.app" {
		t.Fatalf("origins = %q", got)
	}
}
