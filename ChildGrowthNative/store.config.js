// App Store listing for eas metadata:push.
// Private review details come from environment variables so they are never committed:
//   ASC_REVIEW_PHONE (for example +421...), ASC_DEMO_USERNAME, ASC_DEMO_PASSWORD
const config = {
  "configVersion": 0,
  "apple": {
    "copyright": "2026 Michal Fecko",
    "categories": [
      "EDUCATION",
      "LIFESTYLE"
    ],
    "advisory": {
      "alcoholTobaccoOrDrugUseOrReferences": "NONE",
      "contests": "NONE",
      "gamblingSimulated": "NONE",
      "horrorOrFearThemes": "NONE",
      "matureOrSuggestiveThemes": "NONE",
      "medicalOrTreatmentInformation": "NONE",
      "profanityOrCrudeHumor": "NONE",
      "sexualContentGraphicAndNudity": "NONE",
      "sexualContentOrNudity": "NONE",
      "violenceCartoonOrFantasy": "NONE",
      "violenceRealistic": "NONE",
      "violenceRealisticProlongedGraphicOrSadistic": "NONE",
      "gambling": false,
      "unrestrictedWebAccess": false,
      "kidsAgeBand": null,
      "seventeenPlus": false,
      "ageRatingOverride": "NONE",
      "koreaAgeRatingOverride": "NONE"
    },
    "info": {
      "en-US": {
        "title": "Quest Champ",
        "subtitle": "Habits & chores as quests",
        "promoText": "Turn brushing teeth, homework and tidying up into quests kids actually want to finish.",
        "description": "Quest Champ turns everyday habits and chores into a friendly adventure for children ages 5–12 and their families.\n\nFOR KIDS\n• Daily quests like brushing teeth, reading or tidying toys\n• Earn coins and XP, level up and unlock new heroes and build your own town\n• Focus sessions with a calm timer for homework and practice\n• Reminders that help build routines without nagging\n\nFOR PARENTS\n• Create quests and schedules for each child\n• Set rewards your kids can win, like a movie night\n• Link a child's device with a simple QR code or pairing code\n• See progress for the whole family in one dashboard\n\nPRIVACY FIRST\n• Kids can play in guest mode with no account and no email\n• Only parents create cloud accounts\n• No ads, no tracking, no selling of data\n• Delete your account at any time from Settings\n\nQuest Champ is available in English, Czech, Spanish and German.",
        "keywords": [
          "chores",
          "habits",
          "kids",
          "routine",
          "reward",
          "family",
          "chore chart",
          "tasks",
          "parents",
          "focus",
          "timer"
        ],
        "marketingUrl": "https://mikelackovcan.github.io/ChildGrowth/",
        "supportUrl": "https://mikelackovcan.github.io/ChildGrowth/support.html",
        "privacyPolicyUrl": "https://mikelackovcan.github.io/ChildGrowth/privacy.html",
        "screenshots": {
          "APP_IPHONE_67": [
            "./store/ios-screenshots/01-home.png",
            "./store/ios-screenshots/02-world.png",
            "./store/ios-screenshots/03-shop.png",
            "./store/ios-screenshots/04-parent.png",
            "./store/ios-screenshots/05-welcome.png"
          ]
        }
      }
    },
    "release": {
      "automaticRelease": false
    },
    "review": {
      "firstName": "Michal",
      "lastName": "Fecko",
      "email": "mike.fecko@gmail.com",
      "notes": "Quest Champ is a family habit and chore app for children ages 5-12.\n\nHow to review:\n1. Children can use the full core app without an account: on the first screen tap \"Kid - Play now\" (guest mode, no email needed). Quests, rewards, focus sessions and reminders work fully offline on the device.\n2. Parent features (family dashboard, adding a child, linking a child device by QR or pairing code) need a free parent account. On the first screen tap \"Parent\" and sign up with any email address and password; no verification or payment is needed. Then tap \"Add child\" to create a child profile and quests.\n3. Account deletion: sign in, open Settings, choose Delete account and confirm.\n\nThe camera is used only to scan a family QR code when linking a parent and child. There are no ads, no in-app purchases and no tracking. Sign in with Google is not offered on iOS."
    }
  }
};

const review = config.apple.review;
review.phone = process.env.ASC_REVIEW_PHONE || "";
if (process.env.ASC_DEMO_USERNAME && process.env.ASC_DEMO_PASSWORD) {
  review.demoUsername = process.env.ASC_DEMO_USERNAME;
  review.demoPassword = process.env.ASC_DEMO_PASSWORD;
  review.demoRequired = true;
}

module.exports = config;
