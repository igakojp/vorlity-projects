# Vorlity community projects

The projects shown on Vorlity's Community projects page for Vortex.

- `projects-list.js`: the list. Change this one to add or remove a project.
- `projects.json`: what Vorlity reads. GitHub makes it once a day, and after every change to the list, with each project's own name, description and icon.
- `people.json`: who gets a custom profile picture, a banner or a badge in Vorlity. Change this one by hand, see below.
- `live.json`: features that are paused, and messages in Vorlity's bell. Change this one by hand, see below.
- `features.md`: the names to use when you pause a feature.
- `star-codes.json`: the star codes Vorlity can fill in. Made with `node star-codes.js` on a computer, because the wiki doesn't answer GitHub. They're from the [Vortex wiki](https://main.playvortex.wiki/Content_Creators), by its editors, [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).

## Adding someone to people.json

```json
{
  "pictures": {
    "12345": 67890,
    "23456": 78901
  },
  "banners": {
    "12345": 67891
  },
  "famous": {
    "12345": "Makes Vortex videos",
    "34567": ""
  },
  "developers": [12345],
  "contributors": [23456, 34567],
  "supporters": []
}
```

- `pictures`: the person's user ID, then the ID of an approved image from Vortex Create.
- `banners`: the same, for a wide picture at the top of their profile. About 4 times as wide as it is high fits best. Other shapes are cut off at the edges.
- `famous`: the person's user ID, then what shows when you hover the badge. It can be empty: `""`.
- `developers`, `contributors` and `supporters`: user IDs of people who get that Vorlity badge, with commas between them.
- Every line needs a comma at the end, except the last one in each part.
- Changes show up in Vorlity within about an hour. With a typo in the file, Vorlity keeps the last list that worked.

## Pausing a broken feature, or sending a message

Both go in `live.json`:

```json
{
  "pause": {
    "chatBadges": "",
    "mutualFriends": "2.93.0"
  },
  "messages": [
    "Chat badges are broken, a fix is coming soon.",
    { "text": "Vorlity 2.93.0 is out!", "until": "2027-02-01", "link": "https://playvortex.io/settings?vorlity" }
  ]
}
```

- `pause`: the feature's name from `features.md`, then the version that fixes it. Everyone with an older version has it off. With `""` it's off for everyone, until you take the line out again.
- `messages`: a text, or a text with a last day and a link. Everyone sees each message once. Take it out and it leaves the bell too. If you change the text, it counts as a new message.
- It starts within about an hour, a paused feature from the next page someone opens.
- Streamer mode can't be paused, because that would show what it covers.
- When nothing is paused and there's no message, the file is `{ "pause": {}, "messages": [] }`.

The projects aren't made by Vortex or Vorlity.
