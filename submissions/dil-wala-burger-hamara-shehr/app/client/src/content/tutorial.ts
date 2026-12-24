import type { Role } from '../../../shared/rules.ts';

/** What each step shows beside its text. The pages draw these from the same parts as the real screens. */
export type Preview = 'report' | 'confirm' | 'status' | 'decide' | 'heat' | 'tools' | 'priority' | 'flow' | 'proof' | 'review' | 'people' | 'record';
export interface TourStep { title: string; text: string; points: string[]; preview: Preview; to: string; button: string }

/** The tutorial for each role. Staff read it in English, like the rest of their workspace. */
export const TUTORIAL: Record<Role, TourStep[]> = {
  CITIZEN: [
    { title: 'Report a problem', text: 'Tell your city what is broken. It takes about two minutes.', preview: 'report', to: '/report', button: 'Open the report form',
      points: ['Choose what kind of problem it is and add at least one photo.', 'Your phone adds the location. You can also place the pin by hand.', 'You get a tracking ID, such as HS-1042, and can follow every step.'] },
    { title: 'Confirm what neighbours report', text: 'A report counts as verified when three other people confirm it.', preview: 'confirm', to: '/explore', button: 'Find reports near you',
      points: ['Open a report you have seen yourself and choose “Yes, I confirm it”.', 'You cannot confirm your own report.', 'A confirmation earns 3 points once the report is verified or accepted.'] },
    { title: 'Follow the progress', text: 'Every report moves through six public stages, and each colour has one meaning.', preview: 'status', to: '/my-reports', button: 'See my reports',
      points: ['Amber is waiting, blue is being worked on, green is done and red needs attention.', 'The department has a deadline. Late work is shown to everyone.', 'You get a notification whenever something changes.'] },
    { title: 'Decide whether it is fixed', text: 'The department cannot close its own work. A citizen checks it.', preview: 'decide', to: '/dashboard', button: 'Open my dashboard',
      points: ['Compare the photo before with the photo after.', 'Confirm the repair, or say that it is not fixed. You have 7 days.', 'Without an answer it closes as “Unconfirmed”, never as “Resolved”.'] },
    { title: 'Read the Civic Grid', text: 'The map shows every report and where problems gather.', preview: 'heat', to: '/explore', button: 'Open the Civic Grid',
      points: ['Darker areas have more reports close together.', 'Filter by city, area, category, status, priority or period.', 'Select a place to see its own figures.'] },
    { title: 'Make it yours', text: 'A few things that help every day.', preview: 'tools', to: '/settings', button: 'Open settings',
      points: ['Set your home area to see reports near you first.', 'Read the site in English or Urdu, in a light or dark theme.', 'You can open this tutorial again from the menu at any time.'] },
  ],
  OFFICER: [
    { title: 'Start with the overview', text: 'It shows your department’s work as four steps, from new reports to closed ones.', preview: 'flow', to: '/officer', button: 'Open the overview',
      points: ['“Act on these first” lists critical, overdue and nearly due work.', 'Each number opens the matching list.', 'You only see reports that belong to your department.'] },
    { title: 'Know what comes first', text: 'Every report has a priority score from 0 to 100.', preview: 'priority', to: '/officer/complaints', button: 'Open complaints',
      points: ['It combines severity, public impact, confirmations and age.', 'A safety hazard is always Critical and has a 24 hour deadline.', 'Other reports get 3, 7 or 30 days from the moment they are verified or accepted.'] },
    { title: 'Accept and assign', text: 'Open a report to accept it, or reject it with a written reason.', preview: 'status', to: '/officer/complaints', button: 'Open complaints',
      points: ['Assign a field team, and add updates while the work goes on.', 'You can move a deadline, but the reason becomes public.', 'Possible duplicates are pointed out and never merged by themselves.'] },
    { title: 'Prove the repair', text: 'Submit a photo of the finished work. Without one it is refused.', preview: 'proof', to: '/officer/complaints', button: 'Open complaints',
      points: ['Citizens then have 7 days to check it.', 'You cannot close a report yourself.', 'If citizens say it is not fixed, it goes to an administrator.'] },
    { title: 'Watch your results', text: 'Performance compares departments and shows how many deadlines were kept.', preview: 'heat', to: '/impact', button: 'Open performance',
      points: ['The Civic Grid shows where your reports gather.', 'Choose a city or a period to narrow the figures.', 'You can open this tutorial again from the menu at any time.'] },
  ],
  ADMIN: [
    { title: 'Start with what waits for you', text: 'The overview opens with the decisions that only an administrator can make.', preview: 'review', to: '/admin', button: 'Open the overview',
      points: ['Disputed repairs, false-report flags and possible duplicates.', 'Everything below it is live: trends, categories, city scores and departments.', 'Choose a city or a period to narrow the figures.'] },
    { title: 'Settle disputes', text: 'A citizen says a repair is not real, and the department says it is.', preview: 'proof', to: '/admin/disputes', button: 'Open disputes',
      points: ['Compare the two photos and read the comment.', 'Reopen the report or accept the repair.', 'Your reason goes on the public record, so write it for everyone.'] },
    { title: 'Check flags and duplicates', text: 'These keep the record honest.', preview: 'status', to: '/admin/flags', button: 'Open false reports',
      points: ['Uphold a flag only when the evidence is clear.', 'Two reports close together may be the same problem. Compare them first.', 'Nothing is ever deleted. Closed reports stay visible.'] },
    { title: 'Manage people and places', text: 'Officers, departments, field teams, categories and areas.', preview: 'people', to: '/admin/users', button: 'Open users',
      points: ['Suspending an account signs it out immediately.', 'A category sends its reports to one department.', 'Enter real resident figures for each area. The score depends on them.'] },
    { title: 'Trust the record', text: 'Every action is written to an audit log that nobody can edit.', preview: 'record', to: '/admin/audit', button: 'Open the audit log',
      points: ['Your own actions are recorded as well.', 'System shows the rules this site runs with.', 'You can open this tutorial again from the menu at any time.'] },
  ],
};
