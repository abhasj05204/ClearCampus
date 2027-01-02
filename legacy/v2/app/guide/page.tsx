"use client";
import { useState } from "react";
import { GraduationCap, Printer, BookOpenCheck } from "lucide-react";
const slides = [
  [
    "From paper signatures to exam clearance",
    "A student used to carry one sheet between every subject teacher and the class coordinator. ClearCampus makes the outstanding requirements visible to everyone responsible for a decision.",
    [
      ["Student", "See pending work and corrections in one place."],
      ["Faculty", "Review submissions and record subject clearance."],
      ["Coordinator", "Check the entire class and issue approved forms."],
    ],
  ],
  [
    "Set up the college",
    "Open the private workspace as the owner first. The first signed-in user becomes Super Admin. Use sample data while testing.",
    [
      [
        "Academics",
        "Add a group and college. Create a class, choose Semester or Year and set the first and last teaching months.",
      ],
      [
        "People",
        "Register each sign-in email and unique enrollment or employee ID. Grant site access separately. A coordinator can teach too.",
      ],
      [
        "Subject mapping",
        "Add subjects under the class and assign teachers. Enroll returning students in the next class to preserve earlier records.",
      ],
    ],
  ],
  [
    "Check attendance",
    "Enter monthly counts by subject. A missing month prevents closure. Record 0 of 0 when no classes were held.",
    [
      [
        "Calculation",
        "Divide the total attended by total classes held across all subjects. A month with more classes contributes more to the result.",
      ],
      [
        "Example",
        "A student who attended 8 of 10 and 7 of 10 classes has 15 of 20 overall. Exactly 75% meets the attendance rule.",
      ],
      [
        "Corrections",
        "Review the activity history. Administrators can reopen attendance before the first form is approved.",
      ],
    ],
  ],
  [
    "Replace each signature",
    "Publish every requirement before the first student is cleared for the subject. Faculty approval records the reviewer and time.",
    [
      [
        "Submit",
        "Students upload a PDF, DOC or DOCX up to 10 MB. Physical records can be verified in person.",
      ],
      [
        "Review",
        "Return incomplete work with feedback. The student can correct and resubmit, including after the original deadline.",
      ],
      [
        "Clear",
        "Accept every task, then clear the subject. A subject with no tasks still requires faculty approval.",
      ],
    ],
  ],
  [
    "Issue examination forms",
    "Close attendance after all counts have been reviewed. The system checks every candidate individually, including during bulk approval.",
    [
      [
        "Ready",
        "At least 75% overall, complete attendance, every subject signed off and an active account.",
      ],
      [
        "Approved",
        "Print a numbered clearance form individually or in a batch. Select Save as PDF in the browser print dialog.",
      ],
      [
        "Forwarded",
        "The coordinator submits on the university portal separately and then records the status in ClearCampus.",
      ],
    ],
  ],
  [
    "Demonstrate the workflow",
    "Use the separate student demo with a fictional file. Its records have no effect on the college workspace.",
    [
      [
        "Student view",
        "Open Deep Learning and submit the missing laboratory report.",
      ],
      [
        "Faculty view",
        "Review outstanding work. Return one file with feedback, resubmit as the student and approve both subjects.",
      ],
      [
        "Coordinator view",
        "Approve the cleared student and preview the sample examination form.",
      ],
    ],
  ],
  [
    "System and testing",
    "The application uses React, TypeScript and a Cloudflare Worker with a relational D1 database and R2 file storage.",
    [
      [
        "Permissions",
        "Hosted sign-in identifies the user. The server checks the college, assigned class and subject for each operation.",
      ],
      [
        "Automated checks",
        "Local tests cover duplicate enrollments, role restrictions, incomplete months, the 75% boundary, corrections and bulk approval.",
      ],
      [
        "Before a pilot",
        "Validate actual sign-ins, storage, retention, file safety, expected traffic and the college’s attendance policy with authorized staff.",
      ],
    ],
  ],
] as const;
export default function Guide() {
  const [page, set] = useState(0);
  return (
    <main className="wrap guide">
      <style>{`
 .guide{max-width:1100px;padding-bottom:30px}
 .guide .controls{display:flex;justify-content:space-between;gap:16px;align-items:center;flex-wrap:wrap;margin:24px 0}
 .guide article{display:none}
 .guide article.selected{display:block}
 .guide h1{max-width:62%;font-size:clamp(28px,3vw,40px)}
 .guide .hero{background-size:46% auto;padding-block:45px}
 .guide p{max-width:58%;margin-top:18px}
 .guide .card p{max-width:none}
 .guide .card{padding:24px;min-height:215px}
 .guide .cards{align-items:stretch}
 @media(max-width:720px){.guide .hero{padding:18px 18px 134px;background-size:auto 125px}.guide h1,.guide p{max-width:none}.guide .card{min-height:auto}}
 @media print{@page{size:landscape;margin:13mm}main.guide,.guide article{display:block!important}.guide article+article{break-before:page}.guide .controls{display:none}.guide .cards{grid-template-columns:repeat(3,1fr)}.guide .hero{print-color-adjust:exact}.guide .card{min-height:0}}
 `}</style>
      <div className="controls">
        <strong>
          <i>
            <GraduationCap />
          </i>
          ClearCampus
        </strong>
        <a href="/">Workspace</a>
        <a href="/demo">Student demo</a>
        <button onClick={() => window.print()}>
          <Printer size={18} />
          Print all slides
        </button>
      </div>
      {slides.map(([title, description, points], i) => (
        <article key={title} className={i === page ? "selected" : ""}>
          <section className="hero">
            <div className="eyebrow">
              <BookOpenCheck size={18} />
              Examination clearance · Project guide
            </div>
            <h1>{title}</h1>
            <p>{description}</p>
          </section>
          <section className="cards">
            {points.map(([heading, body]) => (
              <section className="card" key={heading}>
                <h2>{heading}</h2>
                <p>{body}</p>
              </section>
            ))}
          </section>
        </article>
      ))}
      <div className="controls">
        <button
          className="muted"
          disabled={!page}
          onClick={() => set(page - 1)}
        >
          Previous
        </button>
        <small>
          Slide {page + 1} of {slides.length}
        </small>
        <button
          className="primary"
          onClick={() => {
            set((page + 1) % slides.length);
            window.scrollTo(0, 0);
          }}
        >
          {page === slides.length - 1 ? "Restart" : "Next slide"}
        </button>
      </div>
    </main>
  );
}
