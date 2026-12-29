import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { DeliverablesTab } from '../components/DeliverablesTab';
import { ProjectBriefTab } from '../components/ProjectBriefTab';
import { QuestionsTab } from '../components/QuestionsTab';
import { RequestForm } from '../components/RequestForm';
import type { ClientQuestionItem, DeliverableItem, ProjectBrief } from '../types/analysis';

const sampleBrief: ProjectBrief = {
  project_overview: 'Dental clinic booking website.',
  business_objectives: 'Enable online patient booking.',
  confirmed_requirements: 'Online booking.',
  functional_requirements: 'Appointment form.',
  non_functional_requirements: 'To be confirmed',
  in_scope_items: 'Clinic website.',
  out_of_scope_items: 'To be confirmed',
  technical_requirements: 'To be confirmed',
  project_constraints: 'To be confirmed',
  timeline_and_milestones: 'To be confirmed',
  deliverables: 'Booking website.',
  acceptance_criteria: 'To be confirmed',
  assumptions: 'AI Recommendation: Confirm mobile responsiveness.',
  dependencies: 'To be confirmed',
  client_responsibilities: 'To be confirmed',
  items_awaiting_confirmation: 'Budget, launch date, calendar sync.',
  risks_and_mitigation: 'Timeline ambiguity — agree on phased MVP.',
};

const sampleQuestions: ClientQuestionItem[] = [
  {
    id: 'q-1',
    question: 'What is your target launch date?',
    topic: 'Timeline',
    priority: 'High',
    why_it_matters: 'Needed to plan milestones.',
    related_to: 'Timeline',
  },
  {
    id: 'q-2',
    question: 'Do you have brand colors?',
    topic: 'Design',
    priority: 'Medium',
    why_it_matters: 'Guides visual design.',
    related_to: 'Modern',
  },
];

const sampleDeliverables: DeliverableItem[] = [
  {
    id: 'del-1',
    title: 'Booking Portal',
    description: 'Online appointment form.',
    status: 'confirmed',
    completed: false,
    evidence_quote: 'book appointments online',
  },
  {
    id: 'del-2',
    title: 'SMS Reminders',
    description: 'Automated reminders.',
    status: 'suggested',
    completed: false,
    evidence_quote: null,
  },
];

describe('BriefReady UI components', () => {
  it('validates empty inputs on RequestForm', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    render(
      <RequestForm
        onSubmit={onSubmit}
        onCancel={vi.fn()}
        submitting={false}
        apiError={null}
      />
    );

    await user.click(screen.getByRole('button', { name: /start ai analysis/i }));
    expect(screen.getByRole('alert')).toHaveTextContent(/please enter a project name/i);
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('loads a sample request and submits', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    render(
      <RequestForm
        onSubmit={onSubmit}
        onCancel={vi.fn()}
        submitting={false}
        apiError={null}
      />
    );

    await user.click(screen.getByRole('button', { name: /vague dental clinic website/i }));
    expect(screen.getByLabelText(/project name/i)).toHaveValue('BrightSmile Clinic Portal');

    await user.click(screen.getByRole('button', { name: /start ai analysis/i }));
    expect(onSubmit).toHaveBeenCalledTimes(1);
  });

  it('renders 17 brief sections, allows editing and copying', async () => {
    const user = userEvent.setup();
    const writeText = vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue(undefined);

    const onSaveBrief = vi.fn().mockResolvedValue(undefined);
    render(
      <ProjectBriefTab
        projectName="Dental Clinic"
        category="Website"
        brief={sampleBrief}
        onSaveBrief={onSaveBrief}
      />
    );

    expect(screen.getByText(/17\. risks and mitigation/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /copy complete brief/i }));
    expect(writeText).toHaveBeenCalledTimes(1);
    expect(writeText.mock.calls[0][0]).toContain('PROJECT BRIEF: Dental Clinic');

    await user.click(screen.getByRole('button', { name: /edit 10\. timeline and milestones/i }));
    const textarea = screen.getByDisplayValue('To be confirmed');
    await user.clear(textarea);
    await user.type(textarea, '6 weeks');
    await user.click(screen.getByRole('button', { name: /save/i }));

    await waitFor(() => expect(onSaveBrief).toHaveBeenCalledTimes(1));
    expect(onSaveBrief.mock.calls[0][0].timeline_and_milestones).toBe('6 weeks');
  });

  it('uses continuous numbering across priority groups in QuestionsTab', async () => {
    const user = userEvent.setup();
    const writeText = vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue(undefined);

    render(<QuestionsTab questions={sampleQuestions} projectName="Dental Clinic" />);
    expect(screen.getByText('1. What is your target launch date?')).toBeInTheDocument();
    expect(screen.getByText('2. Do you have brand colors?')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /copy client questions/i }));
    expect(writeText).toHaveBeenCalledTimes(1);
    expect(writeText.mock.calls[0][0]).toContain('2. Do you have brand colors?');
  });

  it('filters, adds, and edits deliverables in DeliverablesTab', async () => {
    const user = userEvent.setup();
    const onUpdateDeliverables = vi.fn().mockResolvedValue(undefined);

    render(
      <DeliverablesTab
        deliverables={sampleDeliverables}
        onUpdateDeliverables={onUpdateDeliverables}
      />
    );

    await user.click(screen.getByRole('button', { name: /^Suggested \(1\)$/i }));
    expect(screen.getByText('SMS Reminders')).toBeInTheDocument();
    expect(screen.queryByText('Booking Portal')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /^All \(2\)$/i }));
    await user.type(screen.getByPlaceholderText(/deliverable name/i), 'Admin Dashboard');
    await user.click(screen.getByRole('button', { name: /^Add$/i }));

    await waitFor(() => expect(onUpdateDeliverables).toHaveBeenCalledTimes(1));
    expect(onUpdateDeliverables.mock.calls[0][0]).toHaveLength(3);
  });
});
