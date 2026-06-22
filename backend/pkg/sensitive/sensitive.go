package sensitive

import (
	"strings"
	"ximi-community/internal/config"
)

type SensitiveFilter struct {
	words map[string]bool
}

var filter *SensitiveFilter

func InitSensitiveFilter() {
	filter = &SensitiveFilter{
		words: make(map[string]bool),
	}
	for _, word := range config.AppConfigInstance.App.SensitiveWords {
		filter.words[word] = true
	}
}

func GetFilter() *SensitiveFilter {
	if filter == nil {
		InitSensitiveFilter()
	}
	return filter
}

func (f *SensitiveFilter) ContainsSensitiveWord(text string) bool {
	for word := range f.words {
		if strings.Contains(text, word) {
			return true
		}
	}
	return false
}

func (f *SensitiveFilter) Filter(text string) string {
	result := text
	for word := range f.words {
		replacement := strings.Repeat("*", len([]rune(word)))
		result = strings.ReplaceAll(result, word, replacement)
	}
	return result
}

func (f *SensitiveFilter) AddWord(word string) {
	f.words[word] = true
}

func (f *SensitiveFilter) RemoveWord(word string) {
	delete(f.words, word)
}

func ContainsSensitive(text string) bool {
	return GetFilter().ContainsSensitiveWord(text)
}

func FilterText(text string) string {
	return GetFilter().Filter(text)
}
