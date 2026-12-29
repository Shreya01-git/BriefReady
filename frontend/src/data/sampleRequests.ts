import type { ProjectCategory } from '../types/analysis';

export interface SampleRequest {
  label: string;
  project_name: string;
  category: ProjectCategory;
  client_request: string;
}

export const SAMPLE_REQUESTS: SampleRequest[] = [
  {
    label: 'Vague Dental Clinic Website',
    project_name: 'BrightSmile Clinic Portal',
    category: 'Website',
    client_request: `Hi team,

We need a modern, attractive, and user-friendly website for our dental clinic (BrightSmile Dental). Right now our old site looks outdated and patients complain it is hard to use on their phones.

We want patients to be able to book appointments online, view our services and doctors, and contact us easily. It should be fast and professional, and we'd also like a simple way for our receptionist to update doctor profiles or blog posts without calling a developer every time.

We're hoping to launch ASAP before our summer campaign starts. Let us know what you need from us and how soon we can get started!

Thanks,
Dr. Maya Patel`,
  },
  {
    label: 'Incomplete Fitness Mobile App',
    project_name: 'PulseTrack Companion App',
    category: 'Mobile App',
    client_request: `We are launching a fitness coaching brand and want a clean mobile app for iOS and Android where clients can log daily workouts, track progress photos, and message their coach.

The app should feel super simple and fast. Coaches need a dashboard to assign weekly plans and see who missed workouts. We also want push notifications and subscription payments built in.

Budget is flexible depending on features, ideally around $8k-$12k, and we want a beta ready in 8 weeks.`,
  },
];
