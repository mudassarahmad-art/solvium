
export const profiles = [
  "Student",
  "Fresh graduate",
  "Experienced professional",
  "Freelancer",
  "Career changer",
] as const;

export type Profile = typeof profiles[number];

export const sectionLabels = {
  summary: "Professional Summary",
  education: "Education",
  experience: "Work Experience",
  projects: "Projects",
  skills: "Skills",
  certifications: "Certifications",
  achievements: "Achievements",
  volunteer: "Volunteer Experience",
  languages: "Languages",
};

export type Section = keyof typeof sectionLabels;

export const allSections = Object.keys(
  sectionLabels
) as Section[];

export type CareerData = {
  profile: Profile;
  name: string;
  email: string;
  phone: string;
  location: string;
  title: string;
  linkedin: string;
  portfolio: string;
  summary: string;
  education: string;
  experience: string;
  projects: string;
  skills: string;
  certifications: string;
  achievements: string;
  volunteer: string;
  languages: string;
};

export const emptyCareer: CareerData = {
  profile: "Student",
  name: "",
  email: "",
  phone: "",
  location: "",
  title: "",
  linkedin: "",
  portfolio: "",
  summary: "",
  education: "",
  experience: "",
  projects: "",
  skills: "",
  certifications: "",
  achievements: "",
  volunteer: "",
  languages: "",
};

export function defaultOrder(profile: Profile): Section[] {
  if (
    profile === "Student" ||
    profile === "Fresh graduate"
  ) {
    return [
      "summary",
      "education",
      "projects",
      "skills",
      "experience",
      "certifications",
      "achievements",
      "volunteer",
      "languages",
    ];
  }

  return [
    "summary",
    "experience",
    "skills",
    "projects",
    "education",
    "certifications",
    "achievements",
    "volunteer",
    "languages",
  ];
}

export function validEmail(value: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
}

export function validPhone(value: string) {
  const digits = value.replace(/\D/g, "");

  return (
    digits.length >= 7 &&
    digits.length <= 15 &&
    /^[+()\d\s.-]+$/.test(value.trim())
  );
}

export function validLink(value: string) {
  if (!value.trim()) return true;

  try {
    const url = new URL(value.trim());

    return (
      ["http:", "https:"].includes(url.protocol) &&
      Boolean(url.hostname) &&
      !url.username &&
      !url.password
    );
  } catch {
    return false;
  }
}

export function wordCount(text: string) {
  return text.trim()
    ? text.trim().split(/\s+/).length
    : 0;
}

export function careerText(
  data: CareerData,
  order: Section[]
) {
  const contacts = [
    data.email,
    data.phone,
    data.location,
    data.linkedin,
    data.portfolio,
  ].filter((item) => item.trim());

  const sections = order
    .filter((key) => data[key].trim())
    .map((key) =>
      sectionLabels[key] + "\n" + data[key].trim()
    );

  return [
    data.name,
    data.title,
    contacts.join(" | "),
    ...sections,
  ].filter(Boolean).join("\n\n");
}

const headings: Record<Section, RegExp> = {
  summary:
    /^(professional summary|summary|profile|objective|career objective|about me)$/i,

  education:
    /^(education|academic background|qualifications|academic qualifications)$/i,

  experience:
    /^(experience|work experience|employment|professional experience|employment history|internships?)$/i,

  projects:
    /^(projects|academic projects|university projects|personal projects|selected projects)$/i,

  skills:
    /^(skills|technical skills|core competencies|key skills|skills and abilities|soft skills)$/i,

  certifications:
    /^(certifications|certificates|courses|training)$/i,

  achievements:
    /^(achievements|awards|honors|accomplishments)$/i,

  volunteer:
    /^(volunteer experience|volunteering|volunteer work)$/i,

  languages:
    /^(languages|language skills)$/i,
};

export function parseResume(
  text: string,
  profile: Profile
) {
  const data = { ...emptyCareer, profile };

  const lines = text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  let current: Section | null = null;

  const unmatched: string[] = [];

  for (const line of lines) {
    const candidate = line.replace(/:$/, "").trim();

    const section = allSections.find(
      (key) => headings[key].test(candidate)
    );

    if (section) {
      current = section;
      continue;
    }

    if (current) {
      data[current] +=
        (data[current] ? "\n" : "") + line;
    } else {
      unmatched.push(line);
    }
  }

  const header = unmatched.join("\n");

  const email = header.match(
    /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i
  );

  const phone = header.match(
    /\+?\d[\d ().-]{5,}\d/
  );

  if (email) data.email = email[0];

  if (phone && validPhone(phone[0])) {
    data.phone = phone[0];
  }

  const links = header.match(/https?:\/\/[^\s|]+/gi) || [];

  for (const link of links) {
    if (/linkedin\.com/i.test(link)) {
      data.linkedin = link;
    } else if (!data.portfolio) {
      data.portfolio = link;
    }
  }

  return {
    data,
    unmatched: unmatched.join("\n"),
  };
}

export type ReviewFinding = {
  section: keyof CareerData;
  message: string;
  advice: string;
  level: "important" | "improvement";
};

export type ReviewCategory = {
  name: string;
  score: number;
  maximum: number;
  explanation: string;
};

const actionVerbs =
  /^(built|created|developed|designed|managed|led|improved|reduced|increased|organized|implemented|analyzed|delivered|supported|coordinated|maintained|prepared|assisted|tested|completed|researched|automated|launched|collaborated|produced|presented|wrote|trained|optimized|planned|achieved|resolved|constructed|evaluated|configured|contributed|deployed)\b/i;

const weakPhrases =
  /\b(hardworking|hard working|team player|responsible for|worked on|helped with|various tasks|good communication skills|quick learner|self motivated|highly motivated)\b/i;

export function reviewCareer(
  data: CareerData,
  imported = false
) {
  const findings: ReviewFinding[] = [];
  const positives: string[] = [];
  const categories: ReviewCategory[] = [];

  function add(
    section: keyof CareerData,
    message: string,
    advice: string,
    level: ReviewFinding["level"] = "improvement"
  ) {
    findings.push({
      section,
      message,
      advice,
      level,
    });
  }

  function category(
    name: string,
    score: number,
    maximum: number,
    explanation: string
  ) {
    categories.push({
      name,
      score: Math.max(0, Math.min(maximum, score)),
      maximum,
      explanation,
    });
  }

  const student =
    data.profile === "Student" ||
    data.profile === "Fresh graduate";

  const evidence = [
    data.experience,
    data.projects,
    data.volunteer,
    data.achievements,
  ].filter(Boolean).join("\n");

  const lines = evidence
    .split(/\r?\n/)
    .map((line) =>
      line.replace(/^[•*-]\s*/, "").trim()
    )
    .filter(Boolean);

  const descriptionLines = lines.filter(
    (line) => wordCount(line) >= 5
  );

  const all = careerText(data, allSections);

  const words = wordCount(all);

  const emailOk = validEmail(data.email);
  const phoneOk = validPhone(data.phone);

  const nameOk = data.name.trim().length >= 2;

  const summaryWords = wordCount(data.summary);

  const educationOk = Boolean(data.education.trim());

  const evidenceOk = wordCount(evidence) >= 12;

  if (!nameOk) {
    add(
      "name",
      imported
        ? "Your name requires manual confirmation."
        : "Your name is missing.",
      "Enter the name you use professionally.",
      "important"
    );
  }

  if (!emailOk) {
    add(
      "email",
      "A valid email address was not detected.",
      "Add a professional email address.",
      "important"
    );
  }

  if (!phoneOk) {
    add(
      "phone",
      "A valid phone number was not detected.",
      "Use your actual number, including country code where appropriate."
    );
  }

  if (!data.title.trim()) {
    add(
      "title",
      "A target role is missing or unconfirmed.",
      "Add a relevant professional title or study specialization."
    );
  }

  if (summaryWords < 15) {
    add(
      "summary",
      "Your professional summary is missing or very short.",
      "Describe your field, strongest relevant abilities and career direction in two or three sentences."
    );
  }

  if (summaryWords > 100) {
    add(
      "summary",
      "Your summary may be too long.",
      "Keep the introduction focused on the target role."
    );
  }

  if (!educationOk) {
    add(
      "education",
      "Education information is missing or not detected.",
      "Add your qualification, institution and completion or expected graduation date.",
      student ? "important" : "improvement"
    );
  }

  if (!evidenceOk) {
    add(
      student ? "projects" : "experience",
      "More evidence of your abilities is needed.",
      student
        ? "Describe a university project, assignment, internship or volunteer activity. Paid employment is not required."
        : "Describe relevant work, independent projects or transferable achievements.",
      "important"
    );
  }

  if (student && data.projects.trim()) {
    positives.push(
      "Your projects provide evidence of practical experience."
    );
  }

  if (emailOk) {
    positives.push("A correctly formatted email address is present.");
  }

  if (evidenceOk) {
    positives.push("You included practical work or project evidence.");
  }

  const actionCount = descriptionLines.filter(
    (line) => actionVerbs.test(line)
  ).length;

  const numericEvidence = lines.some((line) =>
    /(\d+\s*%|\b\d+\s+(users|customers|students|clients|hours|days|projects|members|records|pages|products|reports|applications)\b)/i
      .test(line)
  );

  if (!actionCount && evidenceOk) {
    add(
      student ? "projects" : "experience",
      "Action-led descriptions were not detected.",
      "Begin relevant descriptions with a precise verb such as Built, Analyzed or Coordinated."
    );
  }

  if (!numericEvidence && evidenceOk) {
    add(
      student ? "projects" : "experience",
      "Few measurable details were detected.",
      "If you know the real figures, include project scope, users, time or outcomes. Never invent statistics."
    );
  }

  const duplicates = new Set<string>();
  const seen = new Set<string>();

  for (const line of descriptionLines) {
    const normalized = line.toLowerCase().replace(/\s+/g, " ");

    if (seen.has(normalized)) {
      duplicates.add(line);
    }

    seen.add(normalized);
  }

  if (duplicates.size) {
    add(
      "experience",
      "Repeated descriptions were detected.",
      "Remove duplicates or describe the distinct contribution in each role."
    );
  }

  const weak = [
    data.summary,
    ...descriptionLines,
  ].filter((line) => weakPhrases.test(line));

  if (weak.length) {
    add(
      "summary",
      "Generic wording was detected.",
      "Replace broad claims with a specific example of what you actually did."
    );
  }

  const skills = Array.from(
    new Set(
      data.skills
        .split(/[,;\n•]+/)
        .map((skill) => skill.trim().toLowerCase())
        .filter((skill) => skill.length > 1)
    )
  );

  const supported = skills.filter(
    (skill) =>
      evidence.toLowerCase().includes(skill)
  );

  if (!skills.length) {
    add(
      "skills",
      "A skills list is missing or not detected.",
      "List relevant skills you genuinely possess, separated by commas.",
      "important"
    );
  } else if (!supported.length && evidenceOk) {
    add(
      "skills",
      "Listed skills were not clearly repeated in your supporting examples.",
      "Where accurate, describe how you applied these skills in your projects or work."
    );
  }

  const dateText = [
    data.education,
    data.experience,
    data.projects,
  ].join("\n");

  const hasYear = /\b(19|20)\d{2}\b/.test(dateText);

  const longDates =
    /\b(January|February|March|April|May|June|July|August|September|October|November|December)\s+\d{4}\b/i
      .test(dateText);

  const numericDates =
    /\b\d{1,2}[/-]\d{4}\b/.test(dateText);

  const mixedDates = longDates && numericDates;

  const reversedDates = Array.from(
    dateText.matchAll(
      /\b((?:19|20)\d{2})\s*[-–—]\s*((?:19|20)\d{2})\b/g
    )
  ).some((match) => Number(match[1]) > Number(match[2]));

  if (!hasYear && (educationOk || evidenceOk)) {
    add(
      "education",
      "No recognizable year was detected.",
      "Add accurate academic, project or employment dates."
    );
  }

  if (mixedDates || reversedDates) {
    add(
      "experience",
      reversedDates
        ? "A date range appears to run backwards."
        : "Mixed date formats were detected.",
      "Review your dates and use one consistent format.",
      reversedDates ? "important" : "improvement"
    );
  }

  const linksOk =
    validLink(data.linkedin) &&
    validLink(data.portfolio);

  if (!linksOk) {
    add(
      "linkedin",
      "A portfolio or LinkedIn URL appears malformed.",
      "Use a complete HTTP or HTTPS URL. Link availability is not checked.",
      "important"
    );
  }

  if (words > 1000) {
    add(
      "summary",
      "Your CV may be too long for some roles.",
      "Prioritize the most relevant experience and remove repetition."
    );
  }

  const longLine = descriptionLines.some(
    (line) => wordCount(line) > 45
  );

  if (longLine) {
    add(
      "experience",
      "Some descriptions are unusually long.",
      "Split lengthy descriptions into concise achievement-focused bullets."
    );
  }

  const nonemptySections = allSections.filter(
    (section) => Boolean(data[section].trim())
  ).length;

  category(
    "Completeness",
    (nameOk ? 4 : 0) +
    (emailOk ? 5 : 0) +
    (phoneOk ? 3 : 0) +
    (data.title.trim() ? 3 : 0) +
    (summaryWords >= 15 ? 5 : 0),
    20,
    "Name 4, email 5, phone 3, target role 3 and summary length 5."
  );

  category(
    "Organization indicators",
    Math.min(nonemptySections * 2, 8) +
    (words >= 80 ? 2 : 0),
    10,
    "Two points per populated section up to eight, plus two for at least 80 words. Visual design is not inspected."
  );

  category(
    "Experience or project descriptions",
    (evidenceOk ? 7 : 0) +
    (actionCount ? 5 : 0) +
    (numericEvidence ? 3 : 0),
    15,
    "Practical evidence 7, detected action verbs 5 and measurable details 3. Projects count alongside employment."
  );

  category(
    "Education",
    (educationOk ? 6 : 0) +
    (/\b(19|20)\d{2}\b/.test(data.education) ? 4 : 0),
    10,
    "Education content 6 and a recognizable education year 4."
  );

  category(
    "Skills and supporting evidence",
    Math.min(skills.length * 2, 10) +
    (supported.length ? 5 : 0),
    15,
    "Two points per listed skill up to ten and five for literal skill mentions in practical examples."
  );

  category(
    "Formatting consistency indicators",
    (hasYear ? 4 : 0) +
    (hasYear && !mixedDates && !reversedDates ? 3 : 0) +
    (descriptionLines.length && !duplicates.size ? 3 : 0),
    10,
    "Recognized dates 4, consistent detected date formats 3 and non-repeated descriptions 3."
  );

  category(
    "Readability",
    (words >= 80 && words <= 1000 ? 4 : 0) +
    (descriptionLines.length && !longLine ? 3 : 0) +
    (words >= 40 && !weak.length ? 3 : 0),
    10,
    "Length range 4, concise descriptions 3 and absence of selected generic phrases 3."
  );

  category(
    "Basic ATS indicators",
    Math.min(nonemptySections * 2, 6) +
    (emailOk ? 2 : 0) +
    (words > 0 && linksOk ? 2 : 0),
    10,
    "Recognized section content up to 6, email 2 and no malformed entered links 2. This is not an ATS simulation."
  );

  return {
    findings,
    positives,
    categories,
    weak,
    duplicates: Array.from(duplicates),
    words,
    score: categories.reduce(
      (sum, category) => sum + category.score,
      0
    ),
  };
}

const stopWords = new Set(
  (
    "the and for are with you your our this that from have " +
    "will must who they their has but not all any can may " +
    "job role candidate required requirements looking " +
    "experience skills work working ability strong good " +
    "including team years year knowledge position company " +
    "should also into about other more within such which " +
    "able than using seeking responsibilities ideal " +
    "preferred minimum excellent please apply needed " +
    "where when through both part these those related " +
    "based opportunity professional understanding"
  ).split(/\s+/)
);

export function keywords(text: string) {
  const tokens =
    text.toLowerCase().match(
      /[\p{L}\p{N}][\p{L}\p{N}+#.-]*/gu
    ) || [];

  return Array.from(
    new Set(
      tokens
        .map((word) => word.replace(/[.-]+$/, ""))
        .filter((word) =>
          (
            word.length >= 3 ||
            ["ai", "ml", "ui", "ux", "hr", "it", "qa", "c", "r", "c#"].includes(word)
          ) &&
          !stopWords.has(word) &&
          !/^\d+$/.test(word)
        )
    )
  );
}

export function matchJob(cv: string, job: string) {
  if (!cv.trim() || !job.trim()) {
    throw new Error("Enter both your CV and the job description.");
  }

  const required = keywords(job);
  const available = new Set(keywords(cv));

  if (!required.length) {
    throw new Error("No meaningful job keywords were detected.");
  }

  const matched = required.filter(
    (word) => available.has(word)
  );

  const missing = required.filter(
    (word) => !available.has(word)
  );

  return {
    matched,
    missing,
    total: required.length,
    percentage: Math.round(
      matched.length / required.length * 100
    ),
  };
}
