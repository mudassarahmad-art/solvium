
import {
  describe,
  expect,
  it,
} from "vitest";

import {
  emptyCareer,
  reviewCareer,
  validEmail,
  validPhone,
  validLink,
  matchJob,
  parseResume,
  defaultOrder,
  careerText,
} from "../../src/tools/career/careerEngine";

describe("Career Studio", () => {
  it("gives an empty CV zero points", () => {
    expect(reviewCareer(emptyCareer).score).toBe(0);
  });

  it("validates email addresses", () => {
    expect(validEmail("student@example.com")).toBe(true);
    expect(validEmail("student@")).toBe(false);
  });

  it("validates phone numbers", () => {
    expect(validPhone("+92 300 1234567")).toBe(true);
    expect(validPhone("112")).toBe(false);
  });

  it("rejects invalid portfolio protocols", () => {
    expect(validLink("javascript:alert(1)")).toBe(false);
    expect(validLink("https://example.com")).toBe(true);
  });

  it("accepts student project evidence", () => {
    const review = reviewCareer({
      ...emptyCareer,
      projects:
        "Built a React application for managing university assignments and organizing student project deadlines.",
      skills: "React, JavaScript",
    });

    expect(
      review.findings.some((finding) =>
        finding.message.includes(
          "More evidence of your abilities"
        )
      )
    ).toBe(false);
  });

  it("detects duplicate descriptions", () => {
    const review = reviewCareer({
      ...emptyCareer,
      experience:
        "Built a complete inventory management system.\n" +
        "Built a complete inventory management system.",
    });

    expect(review.duplicates.length).toBe(1);
  });

  it("detects reversed year ranges", () => {
    const review = reviewCareer({
      ...emptyCareer,
      education: "Computer Science 2026-2022",
    });

    expect(
      review.findings.some((finding) =>
        finding.message.includes("backwards")
      )
    ).toBe(true);
  });

  it("keeps scores inside the supported range", () => {
    const review = reviewCareer({
      ...emptyCareer,
      name: "Example Student",
      email: "student@example.com",
      education: "Computer Science 2025",
      skills: "React, JavaScript, TypeScript",
    });

    expect(review.score).toBeGreaterThanOrEqual(0);
    expect(review.score).toBeLessThanOrEqual(100);

    expect(
      review.categories.reduce(
        (sum, item) => sum + item.maximum,
        0
      )
    ).toBe(100);
  });

  it("recognizes resume headings", () => {
    const result = parseResume(
      "Education\nComputer Science\nSkills\nReact, SQL",
      "Student"
    );

    expect(result.data.education).toBe("Computer Science");
    expect(result.data.skills).toBe("React, SQL");
  });

  it("matches literal job keywords", () => {
    const result = matchJob(
      "React JavaScript",
      "React JavaScript Python"
    );

    expect(result.percentage).toBe(67);
    expect(result.missing).toContain("python");
  });

  it("rejects missing job descriptions", () => {
    expect(() => matchJob("React", "")).toThrow();
  });

  it("exports sections in the requested order", () => {
    const text = careerText(
      {
        ...emptyCareer,
        education: "University",
        projects: "Application",
      },
      defaultOrder("Student")
    );

    expect(text.indexOf("Education")).toBeLessThan(
      text.indexOf("Projects")
    );
  });
});
