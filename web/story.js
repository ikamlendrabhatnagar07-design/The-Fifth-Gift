// NEHA owns the scenes. Replace the short practice copy with your own writing.
// An ID is the label before a colon, such as gift. Keep IDs stable when changing text.
// A choice contains [button text, destination ID, optional list of required facts].
window.GIFT_STORY = {
  clues: {
    scarf: "Tara’s burgundy scarf",
    photo: "The childhood photograph",
    time: "The time Dev last saw Tara"
  },
  scenes: {
    gift: {
      when: "SHIMLA  /  CHRISTMAS EVE", title: "The Fifth Gift",
      text: "It's Christmas Eve in Shimla. Exactly one year since Tara disappeared. She was my best friend. We grew up together, shared secrets, and imagined growing old together. I remember those years clearly. But the night she disappeared? Only fragments. Tonight, my elder brother Kabir, Tara's husband Dev, and our mutual friend Isha have gathered in this cabin for Christmas. Four people. Four opened presents. Yet beneath the tree lies a fifth gift, addressed to me.",
      voice: "assets/opening.m4a",
      choices: [["Open the fifth gift", "childhood"]]
    },
    childhood: {
      // NEHA-1: change only the words inside the double quotes on the text line.
      when: "CHILDHOOD  /  MEMORY", title: "One scarf, two friends",
      text: "Tara wraps one end of the burgundy scarf around my neck and keeps the other for herself. 'Now you can't leave me behind,' she laughs. We walk home through the winter fog, neither of us knowing how precious this ordinary afternoon would become.",
      gain: "scarf", image: "assets/scarf.svg",
      // Optional. Leave voice empty until the MP3 is in the assets folder.
      voice: "assets/childhood-voice.m4a",
      choices: [["Return to the cabin", "return"]]
    },
    return: {
      when: "TONIGHT  /  THE CABIN", title: "Kabir goes quiet",
      text: "Kabir goes quiet. \"Where did you find that scarf?\"",
      voice: "assets/return-voice.m4a",
      choices: [["Start asking questions", "investigate"], ["Replay the memory", "childhood"]]
    },
    investigate: {
      when: "TONIGHT  /  THE CABIN", title: "Who should I ask?",
      text: "Ask Isha where the gift came from, compare Dev’s account and bring the photograph to Kabir. The notebook keeps your clues.",
      choices: [
        ["Ask Isha", "isha"], ["Ask Dev", "dev"], ["Ask Kabir", "kabir"],
        ["Play the last memory", "memory", ["scarf", "photo", "time", "asked"]]
      ]
    },
    isha: {
      when: "TONIGHT  /  ISHA", title: "A box of keepsakes",
      text: "Isha shows me a photograph from the same box where she found the scarf. \"I found something that belonged to you. I thought you might want it back.\"",
      voice: "assets/isha-warm.m4a",
      gain: "photo", choices: [["Back to the room", "investigate"]]
    },
    dev: {
      when: "TONIGHT  /  DEV", title: "The last sighting",
      text: "Dev lowers his eyes. \"The last time I saw Tara was just before dinner on Christmas Eve.\"",
      voice: "assets/dev-voice.m4a",
      gain: "time", choices: [["Back to the room", "investigate"]]
    },
    kabir: {
      when: "TONIGHT  /  KABIR", title: "My brother",
      text: "Kabir looks away. \"What is it you want to show me?\"",
      voice: "assets/kabir-voice.m4a",
      choices: [["Show the photograph", "answer", ["photo"]], ["Back to the room", "investigate"]]
    },
    answer: {
      when: "TONIGHT  /  KABIR", title: "Recognition",
      text: "Kabir recognises the photograph. \"Where did Isha find this photograph? Which box?\"",
      voice: "assets/answer-voice.m4a",
      flag: "asked", choices: [["Back to the room", "investigate"]]
    },
    memory: {
      when: "LAST CHRISTMAS  /  PRACTICE", title: "The last memory",
      text: "The three clues and Kabir’s response unlocked this scene. This short rehearsal leaves the story reveal for the authors.",
      choices: [["Follow the sound", "door"], ["Skip to choices", "choice"]]
    },
    door: {
      when: "LAST CHRISTMAS  /  PRACTICE", title: "At the door",
      text: "Here the player will act through the final memory. Add the approved interactions before the release.",
      choices: [["Return to tonight", "choice"]]
    },
    choice: {
      when: "TONIGHT  /  PRACTICE", title: "Three paths",
      text: "Check each branch. The three buttons are neutral until the ending scripts are ready.",
      choices: [["Route A", "a"], ["Route B", "b"], ["Route C", "c"]]
    },
    a: { when: "TEST ENDING  /  A", title: "Route A reached", text: "Test another ending or restart.", choices: [["Other endings", "choice"]] },
    b: { when: "TEST ENDING  /  B", title: "Route B reached", text: "Test another ending or restart.", choices: [["Other endings", "choice"]] },
    c: { when: "TEST ENDING  /  C", title: "Route C reached", text: "Test another ending or restart.", choices: [["Other endings", "choice"]] }
  }
};
