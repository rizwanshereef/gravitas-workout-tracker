export const DEFAULT_WORKOUT_SEQUENCE = [
  "Push",
  "Pull",
  "Legs",
  "Shoulders",
  "Chest",
  "Back",
  "Arms",
  "Cardio",
  "Custom",
];

export const DEFAULT_STRETCHES = {
  Push: ["Doorway Pec Stretch (30s each side)", "Overhead Tricep Stretch (30s each arm)", "Child's Pose (1 min)"],
  Pull: ["Lat Stretch on Rack (30s each side)", "Seated Bicep Stretch (45s)", "Cat-Cow Transitions (10 reps)"],
  Legs: ["Lying Glute Stretch / Figure 4 (45s each)", "Kneeling Hip Flexor Stretch (45s each)", "Seated Hamstring Reach (1 min)"],
  Chest: ["Doorway Pec Stretch (30s each side)", "Wall Chest Stretch (30s each side)"],
  Back: ["Lat Stretch on Rack (30s each side)", "Child's Pose (1 min)", "Cat-Cow Transitions (10 reps)"],
  Shoulders: ["Cross-Body Shoulder Stretch (30s each)", "Neck Rotations (Slow)", "Child's Pose (1 min)"],
  Arms: ["Kneeling Forearm Stretch (45s)", "Overhead Tricep Stretch (30s each)", "Wall Bicep Stretch (30s)"],
  Upper: ["Doorway Pec Stretch (30s each side)", "Lat Stretch on Rack (30s each side)", "Cross-Body Shoulder Stretch (30s each)"],
  Lower: ["Lying Glute Stretch (45s each)", "Kneeling Hip Flexor Stretch (45s each)", "Seated Hamstring Reach (1 min)"],
  Cardio: ["Calf Stretch on Wall (45s each)", "Standing Quad Stretch (30s each)", "Hamstring Sweep (10 reps)"],
  Custom: ["Downward Dog (1 min)", "Child's Pose (1 min)", "Cat-Cow Transitions (10 reps)"],
  "Full Body": ["Downward Dog (1 min)", "Child's Pose (1 min)", "Cat-Cow Transitions (10 reps)"],
};

export const DEFAULT_AI_INSIGHTS = [
  "Consistency beats intensity. Showing up on the days you don't want to is where the real progress happens.",
  "Progressive overload isn't just about adding weight; it's about better form, an extra rep, or less rest time.",
  "Your body builds muscle while resting, not while lifting. Prioritize your recovery!",
  "A 20-minute workout is infinitely better than a 0-minute workout. Just get started.",
  "Track your macros and prioritize protein intake to maximize the effort you put in the gym.",
  "Don't compare your Chapter 1 to someone else's Chapter 20. Focus on your own PRs.",
];

export const DEFAULT_TEMPLATES = {
  Push: {
    title: "Push",
    exercises: [
      { name: "Incline Dumbbell Press", type: "weight", defaultWeightType: "perDumbbell", muscles: ["Upper Chest", "Front Delts", "Triceps"], image: "https://img.icons8.com/ios-filled/100/chest.png" },
      { name: "Flat Machine Chest Press", type: "weight", defaultWeightType: "total", muscles: ["Mid Chest", "Triceps"], image: "https://img.icons8.com/ios-filled/100/bench-press.png" },
      { name: "Overhead Press", type: "weight", defaultWeightType: "total", muscles: ["Shoulders", "Triceps"], image: "https://img.icons8.com/ios-filled/100/shoulders.png" },
      { name: "Tricep Rope Pushdowns", type: "weight", defaultWeightType: "total", muscles: ["Lateral Tricep Head", "Long Tricep Head"], image: "https://img.icons8.com/ios-filled/100/triceps.png" },
    ],
  },
  Pull: {
    title: "Pull",
    exercises: [
      { name: "Wide-Grip Lat Pulldowns", type: "weight", defaultWeightType: "total", muscles: ["Lats", "Rhomboids", "Biceps"], image: "https://img.icons8.com/ios-filled/100/pullups.png" },
      { name: "Seated Cable Rows", type: "weight", defaultWeightType: "total", muscles: ["Mid Back", "Lats", "Biceps"], image: "https://img.icons8.com/ios-filled/100/rowing-machine.png" },
      { name: "Face Pulls", type: "weight", defaultWeightType: "total", muscles: ["Rear Delts", "Traps", "Rotator Cuff"], image: "https://img.icons8.com/ios-filled/100/shoulders.png" },
      { name: "Dumbbell Bicep Curls", type: "weight", defaultWeightType: "perDumbbell", muscles: ["Biceps (Short Head)"], image: "https://img.icons8.com/ios-filled/100/biceps.png" },
    ],
  },
  Legs: {
    title: "Legs",
    exercises: [
      { name: "Barbell Squats", type: "weight", defaultWeightType: "total", muscles: ["Quads", "Glutes", "Core"], image: "https://img.icons8.com/ios-filled/100/squats.png" },
      { name: "Leg Press", type: "weight", defaultWeightType: "total", muscles: ["Quads", "Glutes", "Hamstrings"], image: "https://img.icons8.com/ios-filled/100/squats.png" },
      { name: "Lying Hamstring Curls", type: "weight", defaultWeightType: "total", muscles: ["Hamstrings"], image: "https://img.icons8.com/ios-filled/100/leg.png" },
      { name: "Calf Raises", type: "weight", defaultWeightType: "total", muscles: ["Calves (Gastrocnemius)"], image: "https://img.icons8.com/ios-filled/100/calves.png" },
    ],
  },
  Chest: {
    title: "Chest",
    exercises: [
      { name: "Barbell Bench Press", type: "weight", defaultWeightType: "total", muscles: ["Chest", "Triceps"], image: "https://img.icons8.com/ios-filled/100/bench-press.png" },
      { name: "Incline Dumbbell Press", type: "weight", defaultWeightType: "perDumbbell", muscles: ["Upper Chest", "Front Delts", "Triceps"], image: "https://img.icons8.com/ios-filled/100/chest.png" },
      { name: "Pec Deck Machine Flyes", type: "weight", defaultWeightType: "total", muscles: ["Inner Chest", "Outer Chest"], image: "https://img.icons8.com/ios-filled/100/gymnastics.png" },
    ],
  },
  Back: {
    title: "Back",
    exercises: [
      { name: "Deadlifts", type: "weight", defaultWeightType: "total", muscles: ["Lower Back", "Hamstrings", "Lats"], image: "https://img.icons8.com/ios-filled/100/deadlift.png" },
      { name: "Wide-Grip Lat Pulldowns", type: "weight", defaultWeightType: "total", muscles: ["Lats", "Rhomboids", "Biceps"], image: "https://img.icons8.com/ios-filled/100/pullups.png" },
      { name: "Barbell Rows", type: "weight", defaultWeightType: "total", muscles: ["Mid Back", "Lats", "Biceps"], image: "https://img.icons8.com/ios-filled/100/rowing-machine.png" },
    ],
  },
  Shoulders: {
    title: "Shoulders",
    exercises: [
      { name: "Overhead Dumbbell Press", type: "weight", defaultWeightType: "perDumbbell", muscles: ["Front Delts", "Triceps"], image: "https://img.icons8.com/ios-filled/100/shoulders.png" },
      { name: "Lateral Raises", type: "weight", defaultWeightType: "perDumbbell", muscles: ["Side Delts"], image: "https://img.icons8.com/ios-filled/100/dumbbell.png" },
      { name: "Face Pulls", type: "weight", defaultWeightType: "total", muscles: ["Rear Delts", "Traps"], image: "https://img.icons8.com/ios-filled/100/shoulders.png" },
    ],
  },
  Arms: {
    title: "Arms",
    exercises: [
      { name: "Barbell Curls", type: "weight", defaultWeightType: "total", muscles: ["Biceps"], image: "https://img.icons8.com/ios-filled/100/biceps.png" },
      { name: "Tricep Rope Pushdowns", type: "weight", defaultWeightType: "total", muscles: ["Lateral Tricep Head", "Long Tricep Head"], image: "https://img.icons8.com/ios-filled/100/triceps.png" },
      { name: "Hammer Curls", type: "weight", defaultWeightType: "perDumbbell", muscles: ["Brachialis", "Biceps (Long Head)"], image: "https://img.icons8.com/ios-filled/100/dumbbell.png" },
      { name: "Overhead Cable Tricep Extensions", type: "weight", defaultWeightType: "total", muscles: ["Long Tricep Head"], image: "https://img.icons8.com/ios-filled/100/arm-muscle.png" },
    ],
  },
  Upper: {
    title: "Upper",
    exercises: [
      { name: "Barbell Bench Press", type: "weight", defaultWeightType: "total", muscles: ["Chest", "Triceps"], image: "https://img.icons8.com/ios-filled/100/bench-press.png" },
      { name: "Wide-Grip Lat Pulldowns", type: "weight", defaultWeightType: "total", muscles: ["Lats", "Rhomboids", "Biceps"], image: "https://img.icons8.com/ios-filled/100/pullups.png" },
      { name: "Overhead Press", type: "weight", defaultWeightType: "total", muscles: ["Shoulders", "Triceps"], image: "https://img.icons8.com/ios-filled/100/shoulders.png" },
      { name: "Barbell Rows", type: "weight", defaultWeightType: "total", muscles: ["Mid Back", "Lats", "Biceps"], image: "https://img.icons8.com/ios-filled/100/rowing-machine.png" },
    ],
  },
  Lower: {
    title: "Lower",
    exercises: [
      { name: "Barbell Squats", type: "weight", defaultWeightType: "total", muscles: ["Quads", "Glutes"], image: "https://img.icons8.com/ios-filled/100/squats.png" },
      { name: "Romanian Deadlifts", type: "weight", defaultWeightType: "total", muscles: ["Hamstrings", "Glutes"], image: "https://img.icons8.com/ios-filled/100/deadlift.png" },
      { name: "Leg Press", type: "weight", defaultWeightType: "total", muscles: ["Quads", "Glutes", "Hamstrings"], image: "https://img.icons8.com/ios-filled/100/squats.png" },
      { name: "Calf Raises", type: "weight", defaultWeightType: "total", muscles: ["Calves (Gastrocnemius)"], image: "https://img.icons8.com/ios-filled/100/calves.png" },
    ],
  },
  "Full Body": {
    title: "Full Body",
    exercises: [
      { name: "Barbell Squats", type: "weight", defaultWeightType: "total", muscles: ["Quads", "Glutes"], image: "https://img.icons8.com/ios-filled/100/squats.png" },
      { name: "Barbell Bench Press", type: "weight", defaultWeightType: "total", muscles: ["Chest", "Triceps"], image: "https://img.icons8.com/ios-filled/100/bench-press.png" },
      { name: "Seated Cable Rows", type: "weight", defaultWeightType: "total", muscles: ["Back", "Biceps"], image: "https://img.icons8.com/ios-filled/100/rowing-machine.png" },
      { name: "Overhead Press", type: "weight", defaultWeightType: "total", muscles: ["Shoulders", "Triceps"], image: "https://img.icons8.com/ios-filled/100/shoulders.png" },
    ],
  },
  Cardio: {
    title: "Cardio",
    exercises: [
      { name: "Treadmill Running", type: "cardio", muscles: ["Heart", "Legs"], image: "https://img.icons8.com/ios-filled/100/running.png" },
      { name: "Stationary Bike", type: "cardio", muscles: ["Heart", "Legs"], image: "https://img.icons8.com/ios-filled/100/cycling.png" },
      { name: "Elliptical Machine", type: "cardio", muscles: ["Heart", "Full Body"], image: "https://img.icons8.com/ios-filled/100/trainers.png" },
      { name: "Stair Climber", type: "cardio", muscles: ["Heart", "Glutes", "Calves"], image: "https://img.icons8.com/ios-filled/100/stairs.png" },
    ],
  },
  Custom: {
    title: "Custom",
    exercises: [
      { name: "My Custom Exercise 1", type: "weight", defaultWeightType: "total", muscles: ["Full Body"], image: "https://img.icons8.com/ios-filled/100/dumbbell.png" },
    ],
  },
};

export const DEFAULT_CATEGORY_EXERCISES = {
  Push: [
    "Bench Press", "Incline Dumbbell Press", "Incline Barbell Press", "Flat Machine Chest Press",
    "Decline Bench Press", "Dumbbell Chest Flyes", "Cable Crossovers", "Pec Deck Machine Flyes",
    "Dips", "Overhead Press", "Seated Dumbbell Shoulder Press", "Arnold Press",
    "Lateral Raises", "Cable Lateral Raises", "Tricep Pushdowns", "Tricep Rope Pushdowns",
    "Skull Crushers", "Overhead Cable Tricep Extensions", "Close-Grip Bench Press",
  ],
  Pull: [
    "Deadlifts", "Pull-ups", "Chin-ups", "Lat Pulldowns", "Wide-Grip Lat Pulldowns",
    "Close-Grip Lat Pulldowns", "Barbell Rows", "Pendlay Rows", "Seated Cable Rows",
    "T-Bar Rows", "Chest-Supported Machine Rows", "Single-Arm Dumbbell Rows",
    "Straight-Arm Pulldowns", "Face Pulls", "Reverse Pec Deck Flyes",
    "Bicep Curls", "EZ-Bar Curls", "Dumbbell Bicep Curls", "Hammer Curls",
    "Incline Dumbbell Curls", "Cable Curls", "Preacher Curls",
  ],
  Legs: [
    "Squats", "Barbell Squats", "Front Squats", "Hack Squats", "Leg Press",
    "Bulgarian Split Squats", "Walking Lunges", "Goblet Squats", "Leg Extensions",
    "Romanian Deadlifts", "Stiff-Leg Deadlifts", "Hip Thrusts", "Glute Bridges",
    "Hamstring Curls", "Lying Hamstring Curls", "Seated Leg Curls",
    "Standing Calf Raises", "Seated Calf Raises", "Calf Raises",
  ],
  Chest: [
    "Bench Press", "Barbell Bench Press", "Dumbbell Bench Press", "Incline Dumbbell Press",
    "Incline Barbell Press", "Decline Bench Press", "Flat Machine Chest Press",
    "Cable Crossovers", "High-to-Low Cable Flyes", "Low-to-High Cable Flyes",
    "Pec Deck Flyes", "Dumbbell Chest Flyes", "Weighted Dips", "Push-ups", "Dumbbell Pullovers",
  ],
  Back: [
    "Deadlifts", "Pull-ups", "Chin-ups", "Wide-Grip Lat Pulldowns", "Neutral-Grip Lat Pulldowns",
    "Barbell Rows", "Pendlay Rows", "T-Bar Rows", "Seated Cable Rows",
    "Chest-Supported Rows", "Single-Arm Dumbbell Rows", "Straight Arm Pulldowns",
    "Rack Pulls", "Back Extensions", "Shrugs",
  ],
  Shoulders: [
    "Overhead Press", "Overhead Dumbbell Press", "Seated Barbell Press", "Arnold Press",
    "Lateral Raises", "Cable Lateral Raises", "Machine Lateral Raises",
    "Front Raises", "Reverse Pec Deck", "Bent-Over Rear Delt Flyes",
    "Upright Rows", "Face Pulls", "Dumbbell Shrugs",
  ],
  Arms: [
    "Bicep Curls", "Barbell Curls", "EZ-Bar Curls", "Hammer Curls",
    "Incline Dumbbell Curls", "Preacher Curls", "Concentration Curls", "Cable Curls",
    "Tricep Pushdowns", "Tricep Rope Pushdowns", "Overhead Cable Tricep Extensions",
    "Skull Crushers", "Close-Grip Bench Press", "Tricep Dips", "Tricep Kickbacks", "Wrist Curls",
  ],
  Upper: [
    "Bench Press", "Incline Dumbbell Press", "Overhead Press", "Lateral Raises",
    "Barbell Rows", "Lat Pulldowns", "Seated Cable Rows", "Pull-ups",
    "Face Pulls", "Bicep Curls", "Hammer Curls", "Tricep Pushdowns", "Skull Crushers",
  ],
  Lower: [
    "Squats", "Front Squats", "Leg Press", "Bulgarian Split Squats", "Lunges",
    "Leg Extensions", "Deadlifts", "Romanian Deadlifts", "Hip Thrusts",
    "Hamstring Curls", "Standing Calf Raises", "Seated Calf Raises", "Calf Raises",
  ],
  "Full Body": [
    "Squats", "Deadlifts", "Romanian Deadlifts", "Bench Press", "Incline Dumbbell Press",
    "Overhead Press", "Barbell Rows", "Pull-ups", "Lat Pulldowns",
    "Lunges", "Dips", "Kettlebell Swings", "Burpees", "Plank",
  ],
  Cardio: [
    "Treadmill Running", "Incline Treadmill Walking", "Treadmill Sprints",
    "Stationary Bike", "Assault Bike", "Elliptical Machine",
    "Stair Climber", "Rowing Machine", "Jump Rope", "Swimming",
  ],
  Custom: [
    "Burpees", "Kettlebell Swings", "Box Jumps", "Battle Ropes", "Farmer's Walk",
    "Plank", "Hanging Leg Raises", "Cable Crunches", "Ab Wheel Rollouts",
    "Pallof Presses", "Russian Twists", "Decline Sit-Ups",
  ],
};

export const DEFAULT_CATALOG = {
  workoutSequence: DEFAULT_WORKOUT_SEQUENCE,
  stretches: DEFAULT_STRETCHES,
  aiInsights: DEFAULT_AI_INSIGHTS,
  templates: DEFAULT_TEMPLATES,
  categoryExercises: DEFAULT_CATEGORY_EXERCISES,
};
