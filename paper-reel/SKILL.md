---
name: paper-reel
description: Use when making a 20 to 30 second vertical reel in a cut-paper style that shows a real website or app in use, with every frame made by code.
---
# Paper-cut reel

Make a reel where a paper character has a problem, uses a real website or app, and solves it. Everything that moves is code: Python, OpenCV and ffmpeg. No AI video.

## Before you start, ask the person
1. Who is it for, and what does that person lose today?
2. Which website or app solves it? It must really work.
3. What should the viewer do at the end?

## Order of work
Finish each step before the next. Show the person the script and one still picture before you animate.

1. **Script.** One person, one problem, one fix. About 2.3 spoken words a second.
   - 0 to 2.5 s: the problem, full screen, with something moving in the first 0.2 s
   - 2.5 s to the middle: the website in use, 3 to 5 taps, each with a result you can see
   - the turn: the biggest movement, on the music drop
   - last 4 to 5 s: who it is for and what to do next
2. **Voice and music first.** They set the timing. Keep every start time in one file, `timing.py`. Only use a voice you have permission to use.
3. **Film the website.** Open it in Playwright at phone size, tap through it, and save one picture per frame. Draw a small circle where the finger taps. Hold each answer still for 1.5 s.
4. **Paper pieces.** Cut out pictures, then add a white torn edge, a soft shadow and crumpled colour paper. `starter.py` in this folder has these functions and runs on its own.
5. **Character.** One still picture per pose. Cut at the joints, turn the parts, and step the movement 12 times a second.
   - Arms and legs turn as separate paper parts with a round overlap at the joint. Bending them softly makes double hands.
   - Up to about 20 degrees a joint looks natural.
   - A new pose for every shot.
6. **One file per shot.** Then a change means redoing one shot, not the whole reel.
7. **Small draft with sound.** 540 x 960. Look at a strip of frames and list the 10 worst problems. Fix them and redo only those shots.
8. **One full render.** 1080 x 1920, 30 frames a second, about -14 LUFS.

## Check before you call it done
- Can you follow the first 3 seconds with the sound off?
- Is every number on screen the same as the number spoken?
- Do hands or words cover the important part of the website?
- Is there about 60 px free beside big words?
- Is made-up data clearly a demo? No invented clients, reviews or results.
- If a person or voice is AI-made, say so and switch on the app's AI label.
- Tell the person what you could not check. You can't hear the sound, so ask them to listen.
