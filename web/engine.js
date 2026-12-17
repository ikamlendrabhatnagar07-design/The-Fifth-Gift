// KAVI owns the rules. The same functions are used in the game and in tests.html.
window.GiftEngine = function (story) {
  const {scenes, clues} = story;
  const missing = (state, choice) => (choice[2] || []).filter(key => !state.facts.includes(key));

  function visit(state, id) {
    const scene = scenes[id];
    if (!scene) throw Error('Unknown scene in story.js: ' + id);
    // A Set stores a fact once even if the same scene plays twice.
    const facts = new Set(state.facts);
    if (scene.gain) facts.add(scene.gain);
    if (scene.flag) facts.add(scene.flag);
    return {id, facts: [...facts]};
  }

  function start() { return visit({facts: []}, 'gift'); }
  function choose(state, index) {
    const choice = scenes[state.id].choices[index];
    if (!choice) throw Error('Missing choice on ' + state.id);
    if (missing(state, choice).length) throw Error('This choice is locked');
    return visit(state, choice[1]);
  }
  function entries(state) {
    return state.facts.filter(key => Object.hasOwn(clues, key)).map(key => clues[key]);
  }
  return {start, choose, missing, entries};
};
