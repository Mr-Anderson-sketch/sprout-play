// Every new line Pip says, keyed by its audio file (audio/prompts/<key>.mp3). tools/build-audio.js reads this file,
// so the bubble text and the voice always match. The first prompts (hello, pick, blend…) still live in build-audio.js.
window.SPROUT = window.SPROUT || {};
(function (S) {
  S.LINES = {
    // shared
    last_one: 'Last one!', keep_going: 'Keep going!', here: 'Here.', watch_me: 'Watch me!', your_turn: 'Your turn!',
    go_or_stay: 'Go home, or keep playing?', tap_bounce: 'Tap the bouncing one!', first_this: "Let's play the bouncing one first!",
    lets_go: "Let's go!", my_book: 'Here are all your stickers!', the_end: 'The end!', page_added: 'A new page for your storybook!', story_time: 'Story time!',
    // E1 Sound Safari
    new_sound: 'A new sound!', starts_with: 'starts with', who_starts: 'Who starts with', sort: 'Drop it in the basket that says',
    find_block: 'Find the block that says', that_is: "That's", ends_with: 'Who ends with', ends_in: 'ends with',
    // E3 Say it, Build it
    after_me: 'Say it after me. Then tap the star!', hold_mic: 'Hold the button and say it!', can_listen: "Can I listen? I won't remember it.",
    star: 'A star for saying it!', build_it: 'Build the word',
    // E4 Story Steps
    tricky: 'This word is tricky. It says', find_word: 'Tap the word', read_do: 'Read it. Then make it happen!', which_one: 'Which picture says it?',
    you_read: 'You read a sentence!',
    // M1 Count the Garden
    wants: 'Pip wants', mangoes: 'mangoes', yum: 'Yum!', too_many: 'Too many! Take one out.', need_one_more: 'We need one more.',
    how_many: 'How many? Tap the number.', tap_into: 'Tap them into the basket.', stop: 'Stop!', count_with_me: 'Count with me!',
    // M2 Ten and Some More
    make_ten: 'Make ten!', ten: 'Ten!', make: 'Make', write_it: 'Trace it with your finger.', match_it: 'Tap the one that shows', count_on: 'Count on with me!', more: 'more',
    // M3 Number Builders
    make_tower: 'Make a tower of', which_two: 'Which two make', taller: 'Which tower is taller?', fewer: 'Which tower has fewer?',
    and: 'and', makes: 'make', more_than: 'is more than', fewer_than: 'is fewer than',
    // M4 Tens to a Hundred
    make_rod: 'Snap ten together!', stack: 'Stack the tens with me!', wall: 'Fill the wall!', hundred: 'One hundred!', we_wanted: 'We wanted',
    // story beats (story.js)
    call_friend: 'Call the friend who starts with', share: 'Give one to each friend.', has_one: 'That friend has one already!',
    tap_where: 'Read it. Then tap where it is!', smallest: 'Who is the smallest?', biggest: 'Who is the biggest?',
  };
  // Words the newer lessons and stories need (audio/words/<w>.mp3).
  S.EXTRA_WORDS = ['the', 'a', 'I', 'is', 'in', 'on', 'to', 'no', 'go', 'bus', 'mango', 'pip', 'neelu', 'kachu'];
  // How the placeholder voice should say a word when the spelling misleads it.
  S.SAY_AS = { a: 'uh', I: 'I.', neelu: 'Nee-loo', kachu: 'Kuh-choo', pip: 'Pip' };
})(window.SPROUT);
