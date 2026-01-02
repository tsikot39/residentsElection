import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import LoginPage from '../pages/LoginPage';
import { AuthProvider } from '../context/AuthContext';

// Mock axios
vi.mock('axios', () => ({
  default: {
    create: () => ({
      post: vi.fn().mockResolvedValue({ data: { token: 'test-token', user: {} } }),
      get: vi.fn(),
      interceptors: {
        request: { use: vi.fn() },
        response: { use: vi.fn() },
      },
    }),
  },
}));

const renderWithProviders = (component: React.ReactElement) => {
  return render(
    <BrowserRouter>
      <AuthProvider>{component}</AuthProvider>
    </BrowserRouter>
  );
};

describe('LoginPage Component Tests', () => {
  it('should render login form', () => {
    // Act
    renderWithProviders(<LoginPage />);

    // Assert
    expect(screen.getByRole('button', { name: /sign in/i })).toBeInTheDocument();
    expect(screen.getByLabelText(/email/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/password/i)).toBeInTheDocument();
  });

  it('should have email and password inputs', () => {
    // Arrange
    renderWithProviders(<LoginPage />);

    // Assert
    const emailInput = screen.getByLabelText(/email/i) as HTMLInputElement;
    const passwordInput = screen.getByLabelText(/password/i) as HTMLInputElement;
    
    expect(emailInput.type).toBe('email');
    expect(passwordInput.type).toBe('password');
  });

  it('should update input values when user types', async () => {
    // Arrange
    renderWithProviders(<LoginPage />);
    const emailInput = screen.getByLabelText(/email/i);
    const passwordInput = screen.getByLabelText(/password/i);

    // Act
    fireEvent.change(emailInput, { target: { value: 'test@hospital.com' } });
    fireEvent.change(passwordInput, { target: { value: 'password123' } });

    // Assert
    expect(emailInput).toHaveValue('test@hospital.com');
    expect(passwordInput).toHaveValue('password123');
  });

  it('should display link to register page', () => {
    // Arrange
    renderWithProviders(<LoginPage />);

    // Assert
    const registerLink = screen.getByText(/don't have an account/i);
    expect(registerLink).toBeInTheDocument();
  });

  it('should display forgot password link', () => {
    // Arrange
    renderWithProviders(<LoginPage />);

    // Assert
    const forgotPasswordLink = screen.getByText(/forgot password/i);
    expect(forgotPasswordLink).toBeInTheDocument();
  });
});
