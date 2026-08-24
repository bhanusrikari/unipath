import { render, screen } from '@testing-library/react';
import App from './App';

test('renders the UNIPATH header', () => {
  render(<App />);
  const headerElement = screen.getByText(/UNIPATH/i);
  expect(headerElement).toBeInTheDocument();
});

test('renders the starting point search box', () => {
  render(<App />);
  expect(screen.getByPlaceholderText(/search starting location/i)).toBeInTheDocument();
});
