export const PROFILE = {
  username: "x0cc7",
  displayName: "C. C.",
  uid: "0",
  description: "",
  location: "exactly where i need to be",

  avatar: "./assets/pfp-winter.png",
  background: "./assets/bg.mp4",
  poster: "./assets/bg-poster.jpg",
  backgroundColor: "#000000",

  enterText: "click to enter...",
  enterSub: "@x0cc7",

  audio: [
    {
      title: "JAXK - Redlights [Idleglance]",
      url: "./assets/song.mp3",
      cover: "./assets/cover.webp?v=5",
    },
  ],
  shuffleAudio: false,
  showPlayer: true,
  showVolume: true,

  socials: [
    { icon: "github", label: "GitHub", url: "https://github.com/x0cc7" },
    { icon: "gitlab", label: "GitLab", url: "https://gitlab.com/x0cc7" },
    { icon: "discord", label: "Discord", url: "https://discord.gg/z6EAqeK48p" },
    { icon: "gmail", label: "Email", url: "mailto:x0cc7@proton.me" },
  ],

  nav: [
    { id: "start", label: "start" },
    { id: "projects", label: "projects" },
    { id: "about", label: "about me" },
  ],

  pages: {
    projects: {
      kicker: "selected work",
      title: "projects",
      intro: "hover a project to preview it.",
      projects: [
        {
          title: "Git2Page",
          url: "https://github.com/x0cc7/Git2Page",
          desc: "create and publish a dynamic portfolio by just providing your GitHub username.",
        },
        {
          title: "Clonecord",
          url: "https://github.com/x0cc7/Clonecord",
          desc: "clone Discord servers from the client, as a Vencord plugin.",
        },
        {
          title: "Questcord",
          url: "https://github.com/x0cc7/Questcord",
          desc: "automates Discord Quests with real-time progress tracking.",
        },
        {
          title: "Manycord",
          url: "https://github.com/x0cc7/Manycord",
          desc: "removes Discord's 5-account switcher limit - more accounts, same native switcher.",
        },
        {
          title: "DC-Lyra",
          url: "https://github.com/x0cc7/DC-Lyra",
          desc: "a modular Discord music bot with Lavalink audio, playlists and filters.",
        },
      ],
    },
    about: {
      kicker: "a bit about me",
      title: "about me",
      text: [
        "hey, i'm C. C. — a software engineer building small tools and services with rust and typescript. i like understanding things down to the last detail, which is probably why reverse engineering and discord tooling keep pulling me back.",
        "most of my work ends up around discord: client plugins like Clonecord and Questcord, bots like DC-Lyra with lavalink audio. when something is annoying to use, i'd rather fix it than work around it.",
        "outside of code i'm usually gaming, watching anime or hanging out in some online community.",
      ],
      languages: { github: "x0cc7", gitlab: "x0cc7" },
    },
  },

  theme: {
    text: "#ffffff",
    textDim: "rgba(255,255,255,0.5)",
    icon: "#ffffff",
    accent: "#ffffff",
    card: "rgba(0,0,0,0.5)",
    cardBorder: "rgba(255,255,255,0.3)",
    cardRadius: 20,
    cardWidth: 640,
    blur: 10,
    avatarRadius: 35,
    glowUsername: true,
    glowSocials: true,
    iconGlowColor: "#ffffff",
  },

  effects: {
    background: "snowflakes",
    flakesColor: "#ffffff",
    animatedTitle: true,
    tilt: true,
    typewriter: false,
    typewriterTexts: [],
    typewriterSpeed: 55,
    typewriterHold: 2400,
  },

  protect: true,

  showViews: true,
  views: { workspace: "zpt0-views-72419", counter: "zpt0-views-72419" },
};

export default PROFILE;
