# Iowa Learner's Permit Study App

A comprehensive web-based study tool designed to help you prepare for the Iowa learner's permit knowledge test.

## Features

- **Study Mode** - Learn through questions with immediate feedback and explanations
- **Practice Mode** - Randomized 20-question practice quizzes
- **Mock Permit Test** - Simulate the real 35-question Iowa permit test (need 28/35 = 80% to pass)
- **Review Missed Questions** - Practice questions you previously answered incorrectly
- **Weak Areas** - Auto-generate quizzes focused on your low-scoring categories
- **Progress Dashboard** - Track your overall statistics, category performance, and study streak
- **Daily Goals** - Configurable daily question goal (default: 20)
- **Test Readiness Indicator** - Study progress indicator based on your performance

## Question Bank

- 200 verified questions based on the official Iowa Driver's Manual
- Categories include: Traffic Signs, Traffic Signals, Speed Limits, Right of Way, Intersections, Turning, Passing, Following Distance, Parking, Emergency Vehicles, Railroad Crossings, Impaired Driving, Defensive Driving, Sharing the Road, Pedestrians, School Buses, Vehicle Equipment, Iowa-Specific Rules, and Graduated Driver License

## Iowa Permit Test Facts

- **35 multiple-choice questions**
- **28 correct answers needed (80%) to pass**
- **No time limit**
- Questions based on the official Iowa Driver's Manual

## How to Use

1. Open `index.html` in any modern web browser
2. No server or installation required
3. Your progress is saved automatically in localStorage

## Technology

- HTML5
- CSS3
- Vanilla JavaScript
- localStorage for data persistence

## Project Structure

```
/
├── index.html          # Main HTML file
├── style.css           # Stylesheet
├── app.js              # Application logic
├── data/
│   ├── questions.json  # Question database (200 questions)
│   └── signs.json      # Traffic sign reference data
├── assets/
│   └── signs/          # Sign images (placeholder)
└── README.md
```

## Data Persistence

All progress is stored in your browser's localStorage:
- Questions answered (correct/incorrect)
- Category performance
- Missed questions tracking
- Mock test results
- Practice test results
- Study streak and daily goals

Use the Settings page to reset any data if needed.

## Source

Questions are based on the official **Iowa Driver's Manual** published by the Iowa Department of Transportation (DOT).
