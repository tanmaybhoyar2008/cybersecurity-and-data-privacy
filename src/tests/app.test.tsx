import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import App from '../App';

describe('PrivacyGuard Full Application Integration', () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.sessionStorage.clear();
  });

  it('requires valid Name and Phone on the secured login page before opening the workspace', async () => {
    render(<App />);

    expect(
      screen.getByRole('heading', { name: /Sign In to PrivacyGuard/i })
    ).toBeInTheDocument();

    // Submit empty form -> validation error
    fireEvent.click(
      screen.getByRole('button', { name: /Open Secured Workspace/i })
    );
    expect(await screen.findByRole('alert')).toBeInTheDocument();

    // Enter valid synthetic credentials
    fireEvent.change(screen.getByLabelText(/^Full Name$/i), {
      target: { value: 'Aarav Mehta' },
    });
    fireEvent.change(screen.getByLabelText(/^Phone Number$/i), {
      target: { value: '+91 98765 43210' },
    });
    fireEvent.click(
      screen.getByRole('button', { name: /Open Secured Workspace/i })
    );

    await waitFor(() => {
      expect(
        screen.getByRole('heading', {
          name: /Your Data\. Your Privacy\. Your Control\./i,
        })
      ).toBeInTheDocument();
    });

    // Phone is masked in UI, never stored in localStorage/sessionStorage
    expect(screen.getAllByText(/\+91 XXXXX X3210/).length).toBeGreaterThanOrEqual(1);
    expect(window.sessionStorage.length).toBe(0);
    const localDump = JSON.stringify(window.localStorage);
    expect(localDump).not.toContain('98765 43210');
    expect(localDump).not.toContain('Aarav Mehta');
  });

  it('scans synthetic sample, switches redaction modes, and clears session memory cleanly', async () => {
    render(<App />);

    // Use synthetic demo fill button and sign in
    fireEvent.click(
      screen.getByRole('button', { name: /Use Synthetic Demo Details/i })
    );
    fireEvent.click(
      screen.getByRole('button', { name: /Open Secured Workspace/i })
    );

    await waitFor(() => {
      expect(screen.getByText(/Customer Support Ticket/i)).toBeInTheDocument();
    });

    // Click "Scan in Redaction Studio" on the first synthetic sample
    const sampleButtons = screen.getAllByRole('button', {
      name: /Scan in Redaction Studio/i,
    });
    fireEvent.click(sampleButtons[0]);

    await waitFor(() => {
      expect(screen.getByText(/Sanitized Output/i)).toBeInTheDocument();
    });

    // Switch to Pseudonymization mode
    fireEvent.click(
      screen.getByRole('button', { name: /3\. Pseudonymization/i })
    );

    await waitFor(() => {
      expect(
        screen.getAllByTitle(/Sanitized \(Email, mode: pseudonym\)/)
      ).toHaveLength(2);
    });

    // Trigger Clear Session modal and confirm
    fireEvent.click(screen.getByRole('button', { name: /Clear Session/i }));
    fireEvent.click(screen.getByRole('button', { name: /Clear Session Now/i }));

    await waitFor(() => {
      expect(
        screen.getByText(/No document loaded\. Paste text or upload/i)
      ).toBeInTheDocument();
    });
  });
});
