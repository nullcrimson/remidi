// The page's own word that the app did not load. A file with a fixed name, so that an old page
// whose app files are gone still finds it; before the entry script, so that it hears it fail.
document.addEventListener('error', (e) => {
  const notice = document.getElementById('load-failed');
  if (notice && e.target.type === 'module') notice.hidden = false;
}, true);
