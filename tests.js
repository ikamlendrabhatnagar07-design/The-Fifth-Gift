// These tests run in the browser. They need no network or packages.
(function () {
  const story = window.GIFT_STORY;
  let passed = 0, total = 0;
  function check(name, test) {
    total++;
    const item = document.createElement("li");
    try { test(); passed++; item.textContent = "PASS  ·  " + name; }
    catch (error) { item.style.color = "#ffb4ab"; item.textContent = "FIX  ·  " + name + " — " + error.message; }
    document.getElementById("checks").append(item);
  }
  function verify(ok, detail) { if (!ok) throw Error(detail); }
  check("Files load", () => verify(story && window.GiftEngine, "Check syntax in story.js or engine.js"));
  if (story && window.GiftEngine) {
    const game = window.GiftEngine(story);
    function go(state, id) {
      const choices = story.scenes[state.id].choices;
      const index = choices.findIndex(item => item[1] === id);
      verify(index >= 0, "Missing path from " + state.id + " to " + id);
      return game.choose(state,index);
    }
    const run = (...steps) => steps.reduce(go,game.start());
    function can(state,id) {
      return story.scenes[state.id].choices.some(ch => ch[1] === id && game.missing(state,ch).length === 0);
    }
    const enter = ["childhood","return","investigate"];
    const i = ["isha","investigate"], d = ["dev","investigate"];
    const k = ["kabir","answer","investigate"];
    const completed = [...enter,...i,...d,...k];
    check("Every button points to a real scene", () => {
      for (const [id,s] of Object.entries(story.scenes)) {
        verify(s.title && s.text && s.when && s.choices.length, "Incomplete scene " + id);
        if (s.gain) verify(story.clues[s.gain],"Unknown clue " + s.gain);
        for (const c of s.choices) verify(c[0] && Object.hasOwn(story.scenes,c[1]), id + " points to " + c[1]);
      }
    });
    check("Replay keeps one scarf", () => verify(game.entries(run("childhood","return","childhood")).length===1,"Duplicate or missing clue"));
    check("Kabir needs the photo", () => verify(!can(run(...enter,"kabir"),"answer") && can(run(...enter,...i,"kabir"),"answer"),"Check the photo condition"));
    check("Three clues alone cannot skip Kabir", () => verify(!can(run(...enter,...i,...d),"memory"),"Check the asked flag"));
    check("Isha, Dev and Kabir unlock the final memory", () => verify(can(run(...completed),"memory"),"Missing condition"));
    check("Dev first also works", () => verify(can(run(...enter,...d,...i,...k),"memory"),"Check alternate order"));
    for (const target of ["a","b","c"]) {
      check("Route " + target.toUpperCase() + " is reachable", () => verify(run(...completed,"memory","door","choice",target).id===target,"Bad choice"));
    }
    check("Skip and return to the three choices", () => verify(run(...completed,"memory","choice","a","choice").id==="choice","Bad skip or return"));
    check("New game starts with no clues", () => verify(game.start().id==="gift" && game.start().facts.length===0,"Clear starting state"));
  }
  document.getElementById("score").textContent = passed + " / " + total + " passed";
})();
