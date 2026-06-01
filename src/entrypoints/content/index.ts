export default defineContentScript({
  matches: ['<all_urls>'],
  registration: 'runtime',
  main() {
    // Optional: future video overlay for subtitles on page
  },
});
