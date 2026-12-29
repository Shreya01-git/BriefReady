import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { ProjectBriefTab } from '../components/ProjectBriefTab';
import { QuestionsTab } from '../components/QuestionsTab';
import { RequestForm } from '../components/RequestForm';
import type { ClientQuestionItem, ProjectBrief } from '../types/analysis';

const sampleBrief: ProjectBrief = {
  project_overview: 'Dental clinic booking website.',
  objectives: 'Enable online patient booking.',
  confirmed_deliverables: 'Booking website.',
  functional_requirements: 'Appointment form.',
  technical_requirements: 'To be confirmed',
  constraints: 'To be confirmed',
  timeline: 'To be confirmed',
  responsibilities: 'To be confirmed',
  items_to_be_confirmed: 'Budget, launch date, calendar sync.',
};

const sampleQuestions: ClientQuestionItem[] = [
  {
    id: 'q-1',
    question: 'What is your target launch date?',
    priority: 'High',
    related_to: 'Timeline',
    rationale: 'Needed to plan milestones.',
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

  it('allows editing and copying sections in ProjectBriefTab', async () => {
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

    await user.click(screen.getByRole('button', { name: /copy complete brief/i }));
    expect(writeText).toHaveBeenCalledTimes(1);
    expect(writeText.mock.calls[0][0]).toContain('PROJECT BRIEF: Dental Clinic');

    await user.click(screen.getByRole('button', { name: /edit timeline/i }));
    const textarea = screen.getByDisplayValue('To be confirmed');
    await user.clear(textarea);
    await user.type(textarea, '6 weeks');
    await user.click(screen.getByRole('button', { name: /save/i }));

    await waitFor(() => expect(onSaveBrief).toHaveBeenCalledTimes(1));
    expect(onSaveBrief.mock.calls[0][0].timeline).toBe('6 weeks');
  });

  it('copies client questions in QuestionsTab', async () => {
    const user = userEvent.setup();
    const writeText = vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue(undefined);

    render(<QuestionsTab questions={sampleQuestions} projectName="Dental Clinic" />);
    await user.click(screen.getByRole('button', { name: /copy client questions/i }));
    expect(writeText).toHaveBeenCalledTimes(1);
    expect(writeText.mock.calls[0][0]).toContain('What is your target launch date?');
  });
});
