import { SectionHeading } from '../components/ui';

const sections = [
  { h: 'The service', p: 'ResumeCraft builds and exports resumes. It is provided as-is; templates and ATS guidance are advisory and no tool can guarantee an interview or a specific parser result.' },
  { h: 'Your account', p: 'You are responsible for the accuracy of what you put in your resume and for keeping your password to yourself. Do not use the service to impersonate someone else or to apply fraudulently.' },
  { h: 'Plans and payment', p: 'The Free plan is free. Paid plans are billed monthly through Stripe when payment is configured; on this deployment no payment provider is connected and plan changes are preview-only.' },
  { h: 'Acceptable use', p: 'No automated scraping of other users, no attempts to access accounts that are not yours, no uploading unlawful content. Rate limits apply to authentication, AI calls and form submissions.' },
  { h: 'Content ownership', p: 'Your resume content stays yours. We claim no licence over it beyond storing and rendering it so the product can work.' },
  { h: 'Liability', p: 'To the extent permitted by law, the service is provided without warranties and liability is limited to the amount you paid in the previous twelve months.' },
  { h: 'Changes', p: 'Material changes to these terms will be shown in the product before they take effect.' },
];

export default function Terms() {
  return (
    <div className="container-page max-w-3xl py-14">
      <SectionHeading eyebrow="Terms" title="The plain-language version" body="Short, because a resume builder should not need fourteen pages." />
      <div className="mt-8 space-y-6">
        {sections.map((s, i) => (
          <section key={s.h}>
            <h2 className="text-base font-semibold text-navy-900">
              {i + 1}. {s.h}
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed text-navy-600">{s.p}</p>
          </section>
        ))}
      </div>
    </div>
  );
}
