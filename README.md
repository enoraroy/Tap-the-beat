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
**both the tempo and the volume of the game can be changed to your liking !**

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

### Customizable keyboard controls

Default key mapping:

| Key | Limb |
|---|---|
| ← Left Arrow | Left Hand |
| → Right Arrow | Right Hand |
| ↓ Down Arrow | Left Foot |
| ↑ Up Arrow | Right Foot |

Keys can be customized to suit your preferences!!

### Audio system
The application uses the browser's **Web Audio API** to generate sounds directly, without requiring external audio files.

Available audio options:
- Metronome on/off.
- Drum sounds on/off.
- Independent audio controls.

## Scoring System

In Keyboard Mode, each input is evaluated according to its timing accuracy.

| Timing difference | Feedback | Points |
|---|---|---:|
| ≤ 45 ms | Perfect | 100 |
| 46–100 ms | Close | 50 |
| > 100 ms | Miss | 0 |
| No input | Missed note | 0 |
| Incorrect input | Wrong input | -25 |

The final results include:
- Total score.
- Overall accuracy.
- Correct hits.
- Missed notes.
- Incorrect inputs.
- Early and late hits.
- Detailed statistics for each limb.

## Calibration

An integrated latency calibration system helps compensate for differences between keyboard input, audio output, and display timing.

Calibration options include:
- Click-based latency adjustment.
- Manual offset adjustment.

## Technologies

The application is built using the following web technologies:

- **HTML5** : Application structure.
- **CSS3** : Styling and animations.
- **JavaScript (ES Modules)** : Application logic.
- **Canvas 2D** : Rhythm visualization and rendering.
- **Web Audio API** : Audio generation and synchronization.
- **@tonejs/midi** : MIDI file parsing.


## Installation

### Requirements

- A modern web browser.
- PHP (for the local development server).

### Run locally

Clone the repository:

```bash
git clone https://github.com/YOUR-USERNAME/YOUR-REPOSITORY.git
```

Navigate to the project directory:

```bash
cd YOUR-REPOSITORY
```

Start the local PHP server:

```bash
php -S localhost:8000
```

Open the following address in your browser:

```text
http://localhost:8000
```

## How to Use

1. Open the application.
2. Import an existing MIDI exercise.
3. Check the detected tracks and instrument assignments.
4. Assign the tracks to the corresponding limbs if necessary.
5. Adjust the BPM.
6. Choose between Visual Mode and Keyboard Mode.
7. Press Play and follow the rhythm.

In Keyboard Mode, use the assigned keys to hit the notes as they reach the hit line.

## Project Structure

The following is the proposed project organization:

```text
rhythm-game/
│
├── index.html
│
├── css/
│   └── style.css
│
├── js/
│   ├── main.js
│   ├── clock.js
│   ├── chart.js
│   ├── midiImport.js
│   ├── renderer.js
│   ├── drumkit.js
│   ├── audio.js
│   ├── input.js
│   ├── scoring.js
│   └── ui.js
│
├── vendor/
│
└── exercises/
```

