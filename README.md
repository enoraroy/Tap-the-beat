# Tap-the-beat

A rythm game that you can play in your very own web browser !
I've been thinking about this game thanks to my instagram feed, which is currently full of rhythmic games that ask you to tap on your table with your hands and on the floor with your feet by following notes as they scroll down the screen and playing them at the right moment.
I was frustrated since I couldn't use my own rhythms !

So, using AI (free version of Claude) and a bit of my knowledge in HTML and CSS, I tried to create that kind of game. However, here, you can import your own MIDI (`.mid`) files !

## Features

The game is built around four independent columns, each representing a limb:

- Left Hand
- Right Hand
- Left Foot
- Right Foot

Rhythmic events scroll vertically towards a hit line, where the player must perform the corresponding action.

### Two different gameplay

I wanted to be able to play with my keyboard, and on my own.

**Visual Mode**
- Follow the rhythm visually.
- No keyboard input required.
- No scoring system.

The goal of this mode is to perform the rhythmic exercices on your desk and on the floor! 

**Keyboard Mode**
- Play along using your keyboard.
- Each limb is assigned a key.
- Statistics on your timing and a score is given at the end!

### MIDI Import

The main goal is to import existing MIDI exercises (.mid) directly into the application.
Automatically, the tracks are detected and, when possible, the instruments are assigned to the tracks.

Then, the user have to assign manually tracks to different limbs. The user can also chose to ignore tracks.
Automatic track detection.

