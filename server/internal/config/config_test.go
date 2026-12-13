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
