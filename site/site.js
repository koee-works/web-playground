/* The home page: its shadows, and copying the prompt. */
(function () {
  'use strict';
  DitherShadow.init();

  var said = document.getElementById('copied');
  document.getElementById('copy').addEventListener('click', function () {
    var prompt = document.getElementById('prompt');
    navigator.clipboard.writeText(prompt.textContent).then(function () {
      said.textContent = 'Copied';
    }, function () {
      // Select it instead, so that it can be copied by hand.
      getSelection().selectAllChildren(prompt);
      said.textContent = 'Selected. Press Ctrl+C or ⌘C to copy it.';
    });
  });
})();
