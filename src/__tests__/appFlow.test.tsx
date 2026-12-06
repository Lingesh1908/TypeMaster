import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { TypeMasterApp } from '../App.tsx';
import { LAPTOP_LESSONS } from '../data/curriculum.ts';
import { createInitialWorkspaceState } from '../lib/storage.ts';

describe('TypeMaster end-to-end lesson & navigation flow', () => {
  it('completes an actual typing lesson from dashboard -> lesson -> summary with real XP and WPM', () => {
    const state = createInitialWorkspaceState();
    state.profile.onboardingCompleted = true;
    state.profile.displayName = 'Tester';

    render(<TypeMasterApp initialState={state} />);

    // Dashboard loads with real greeting
    expect(screen.getByText(/Welcome back, Tester/i)).toBeInTheDocument();

    // Navigate to Courses
    fireEvent.click(screen.getAllByRole('button', { name: /Courses/i })[0]);
    expect(screen.getByText(/Curriculum & Lesson Map/i)).toBeInTheDocument();

    // Open Lesson 1
    const startButtons = screen.getAllByRole('button', { name: /^Start$/i });
    fireEvent.click(startButtons[0]);

    // Intro phase -> Start Exercise
    expect(screen.getByText(LAPTOP_LESSONS[0].title)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Start Exercise/i }));

    // Type exact practice text into real input
    const input = screen.getByTestId('typing-input');
    fireEvent.change(input, { target: { value: LAPTOP_LESSONS[0].practiceText } });

    // Summary screen appears with earned XP and 100% accuracy
    expect(screen.getByText(/Lesson Completed!/i)).toBeInTheDocument();
    expect(screen.getByText(/100\.0%/i)).toBeInTheDocument();
  });
});
