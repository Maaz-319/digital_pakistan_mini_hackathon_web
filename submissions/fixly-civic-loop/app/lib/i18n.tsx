const dict = {
  en: {
    sample: "Sample data · Starting in Lahore", h1a: "Not fixed", h1b: "until", h1c: "you", h1d: "say so.",
    sub: "Report a broken drain, road or light. Watch it move. It stays open until you have seen the repair yourself.",
    report: "Report an issue", near: "See issues near me", priv: "Your name stays private",
    how: "How it works", depts: "Departments", privacy: "Privacy", confirmed: "Confirmed fixed", byRep: "by the person who reported it",
    s1: "Complaints registered", s2: "Confirmed fixed", s3: "Closed by admin", s4: "In progress", s5: "Waiting",
    storyH: "One drain, four steps, and you hold the last one.", example: "An example story with a made-up person.",
    st1: "Ayesha pins the drain", st1p: "A photo if she has one, two lines in her own words. It reaches the water department for her area.",
    st2: "The street joins in", st2p: "Neighbours upvote instead of filing the same thing again. Severity rises.",
    st3: "The crew must show it", st3p: "“Solved” is not accepted without a written note. A photo of the spot can go with it.",
    st4: "Ayesha decides", st4p: "Fixed? The loop closes. Still broken? It opens again, with its history.",
    bandH: "A closed ticket is not a fixed street.", ct: "A closed ticket", cta1: "Someone marks it resolved", cta2: "No proof needed", cta3: "You start again from zero",
    fl: "A Fixly loop", fl1: "Repair note required", fl2: "You say yes or no", fl3: "Reopens with its whole history",
    phoneH: "Made for a phone on a busy street.", p1: "Choose your area", p1p: "From 500 metres to 10 kilometres.", p2: "Report in your own words", p2p: "Optional photo, pin, a suggested department.", p3: "Know what needs you", p3p: "Every complaint and its next step.",
    cityH: "See what your city is reporting.", sampleNote: "Sample data shown.", breaking: "What is breaking", byCat: "All time, by category",
    hot: "Hotspot this week", hotP: "23 new complaints in 7 days, mostly sewerage.", deptT: "Departments", deptSub: "Confirmed fixes out of complaints received",
    faqH: "Fair questions.", endH1: "Your street.", endH2: "Your say.", foot: "Fixly is an independent platform, not a government service.",
    about: "About", terms: "Terms", open: "Open the app",
  },
} as const;
export type Dict = (typeof dict)["en"];
export const useLang = () => ({ t: dict.en as Dict, lang: "en" as const });
