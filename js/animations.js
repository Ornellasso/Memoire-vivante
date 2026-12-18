(function () {
  "strict";

  function replay(element, className) {
    if (!element) return;
    element.classList.remove(className);
    void element.offsetWidth;
    element.classList.add(className);
  }

  window.MEMOIRES_ANIMATIONS = { replay };
})();
