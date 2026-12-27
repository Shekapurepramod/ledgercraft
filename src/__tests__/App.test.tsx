import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeAll, describe, expect, it } from 'vitest';
import App from '../App';

// Polyfill ResizeObserver for Recharts inside jsdom
beforeAll(() => {
  globalThis.ResizeObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
  window.scrollTo = () => {};
});

describe('LedgerCraft UAT / Component Integration Tests', () => {
  it('loads seed dataset, navigates workspace views, and enforces Auditor RBAC restrictions', async () => {
    const user = userEvent.setup();
    render(<App />);

    // Overview loads with seeded KPI heading
    expect(await screen.findByRole('heading', { name: /Financial Overview/i })).toBeInTheDocument();
    expect(screen.getByText(/Total Inflow/i)).toBeInTheDocument();
    expect(screen.getByText(/Anomaly Detection/i)).toBeInTheDocument();

    // Navigate to Transactions ledger
    await user.click(screen.getByRole('button', { name: /Transactions/i }));
    expect(await screen.findByRole('heading', { name: /Transactions Ledger/i })).toBeInTheDocument();

    // Switch role to External Auditor (read-only)
    await user.selectOptions(screen.getByLabelText(/Switch demo RBAC role/i), 'auditor');
    await waitFor(() => {
      expect(screen.getByRole('button', { name: /Add Entry/i })).toBeDisabled();
    });

    // Navigate to Security & Audit and verify hash chain
    await user.click(screen.getByRole('button', { name: /Security & Audit/i }));
    expect(await screen.findByRole('heading', { name: /Security, RBAC & Audit Trail/i })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Verify Hash Chain/i }));
    expect(await screen.findByText(/Audit Chain Verified/i)).toBeInTheDocument();

    // Navigate to Project Report hub
    await user.click(screen.getByRole('button', { name: /Project Report/i }));
    expect(await screen.findByRole('heading', { name: /SPPU Project Documentation Hub/i })).toBeInTheDocument();
    expect(screen.getAllByText(/IPW681FP/i).length).toBeGreaterThanOrEqual(1);
  });
});
