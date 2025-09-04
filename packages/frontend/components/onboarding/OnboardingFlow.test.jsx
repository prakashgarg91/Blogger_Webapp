import React from 'react'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import '@testing-library/jest-dom'
import OnboardingFlow from './OnboardingFlow'

// Mock useAuth hook
jest.mock('../../hooks/useAuth', () => ({
  useAuth: () => ({
    user: {
      name: 'John Doe',
      email: 'john@example.com'
    }
  })
}))

// Mock framer-motion
jest.mock('framer-motion', () => ({
  motion: {
    div: ({ children, ...props }) => <div {...props}>{children}</div>
  },
  AnimatePresence: ({ children }) => <div>{children}</div>
}))

describe('OnboardingFlow', () => {
  const mockOnComplete = jest.fn()

  beforeEach(() => {
    jest.clearAllMocks()
    // Mock localStorage
    Object.defineProperty(window, 'localStorage', {
      value: {
        setItem: jest.fn(),
        getItem: jest.fn(),
        removeItem: jest.fn()
      },
      writable: true
    })
  })

  test('renders welcome step initially', () => {
    render(<OnboardingFlow onComplete={mockOnComplete} />)
    
    expect(screen.getByText('Welcome to Blogger Manager!')).toBeInTheDocument()
    expect(screen.getByText('Let\'s get you set up for success')).toBeInTheDocument()
    expect(screen.getByText('Welcome, John!')).toBeInTheDocument()
  })

  test('displays progress indicators', () => {
    render(<OnboardingFlow onComplete={mockOnComplete} />)
    
    // Should show 6 progress steps (numbered 1-6)
    const progressSteps = screen.getAllByText(/^[1-6]$/)
    expect(progressSteps).toHaveLength(6)
  })

  test('navigation buttons work correctly', () => {
    render(<OnboardingFlow onComplete={mockOnComplete} />)
    
    const nextButton = screen.getByText('Next')
    const prevButton = screen.getByText('Previous')
    
    expect(nextButton).toBeEnabled()
    expect(prevButton).toBeDisabled() // Should be disabled on first step
  })

  test('can navigate to next step', () => {
    render(<OnboardingFlow onComplete={mockOnComplete} />)
    
    const nextButton = screen.getByText('Next')
    fireEvent.click(nextButton)
    
    expect(screen.getByText('Tell us about yourself')).toBeInTheDocument()
    expect(screen.getByText('Help us personalize your experience')).toBeInTheDocument()
  })

  test('profile step renders correctly', () => {
    render(<OnboardingFlow onComplete={mockOnComplete} />)
    
    const nextButton = screen.getByText('Next')
    fireEvent.click(nextButton)
    
    expect(screen.getByLabelText('First Name')).toBeInTheDocument()
    expect(screen.getByLabelText('Last Name')).toBeInTheDocument()
    expect(screen.getByLabelText('What\'s your role?')).toBeInTheDocument()
    expect(screen.getByLabelText('How much blogging experience do you have?')).toBeInTheDocument()
  })

  test('can input user data in profile step', () => {
    render(<OnboardingFlow onComplete={mockOnComplete} />)
    
    const nextButton = screen.getByText('Next')
    fireEvent.click(nextButton)
    
    const firstNameInput = screen.getByLabelText('First Name')
    const lastNameInput = screen.getByLabelText('Last Name')
    
    fireEvent.change(firstNameInput, { target: { value: 'Jane' } })
    fireEvent.change(lastNameInput, { target: { value: 'Smith' } })
    
    expect(firstNameInput.value).toBe('Jane')
    expect(lastNameInput.value).toBe('Smith')
  })

  test('goals step allows multiple selections', () => {
    render(<OnboardingFlow onComplete={mockOnComplete} />)
    
    // Navigate to goals step
    const nextButton = screen.getByText('Next')
    fireEvent.click(nextButton) // Profile step
    fireEvent.click(nextButton) // Goals step
    
    expect(screen.getByText('What are your goals?')).toBeInTheDocument()
    expect(screen.getByText('Grow my audience')).toBeInTheDocument()
    expect(screen.getByText('Increase engagement')).toBeInTheDocument()
    
    // Click on a goal
    const audienceGoal = screen.getByText('Grow my audience').closest('div')
    fireEvent.click(audienceGoal)
    
    // Should highlight the selected goal
    expect(audienceGoal).toHaveClass('border-blue-500')
  })

  test('features step displays available features', () => {
    render(<OnboardingFlow onComplete={mockOnComplete} />)
    
    // Navigate to features step
    const nextButton = screen.getByText('Next')
    fireEvent.click(nextButton) // Profile step
    fireEvent.click(nextButton) // Goals step
    fireEvent.click(nextButton) // Features step
    
    expect(screen.getByText('Choose your features')).toBeInTheDocument()
    expect(screen.getByText('Analytics Dashboard')).toBeInTheDocument()
    expect(screen.getByText('SEO Optimization')).toBeInTheDocument()
    expect(screen.getByText('AI Content Assistant')).toBeInTheDocument()
  })

  test('preferences step displays settings', () => {
    render(<OnboardingFlow onComplete={mockOnComplete} />)
    
    // Navigate to preferences step
    const nextButton = screen.getByText('Next')
    for (let i = 0; i < 4; i++) {
      fireEvent.click(nextButton)
    }
    
    expect(screen.getByText('Set your preferences')).toBeInTheDocument()
    expect(screen.getByText('Email notifications')).toBeInTheDocument()
    expect(screen.getByText('Dark mode')).toBeInTheDocument()
    expect(screen.getByText('Auto-save drafts')).toBeInTheDocument()
  })

  test('complete step shows summary', () => {
    render(<OnboardingFlow onComplete={mockOnComplete} />)
    
    // Navigate to complete step
    const nextButton = screen.getByText('Next')
    for (let i = 0; i < 5; i++) {
      fireEvent.click(nextButton)
    }
    
    expect(screen.getByText('You\'re all set!')).toBeInTheDocument()
    expect(screen.getByText('Congratulations, John!')).toBeInTheDocument()
    expect(screen.getByText('Your Setup Summary:')).toBeInTheDocument()
  })

  test('can go back to previous steps', () => {
    render(<OnboardingFlow onComplete={mockOnComplete} />)
    
    const nextButton = screen.getByText('Next')
    const prevButton = screen.getByText('Previous')
    
    // Go to step 2
    fireEvent.click(nextButton)
    expect(screen.getByText('Tell us about yourself')).toBeInTheDocument()
    
    // Go back to step 1
    fireEvent.click(prevButton)
    expect(screen.getByText('Welcome to Blogger Manager!')).toBeInTheDocument()
  })

  test('calls onComplete when onboarding is finished', async () => {
    render(<OnboardingFlow onComplete={mockOnComplete} />)
    
    // Navigate through all steps
    const nextButton = screen.getByText('Next')
    for (let i = 0; i < 5; i++) {
      fireEvent.click(nextButton)
    }
    
    // Complete setup button should be present on final step
    const completeButton = screen.getByText('Complete Setup')
    fireEvent.click(completeButton)
    
    await waitFor(() => {
      expect(mockOnComplete).toHaveBeenCalledWith(expect.objectContaining({
        firstName: 'John',
        lastName: '',
        goals: [],
        features: [],
        preferences: expect.any(Object)
      }))
    })
  })

  test('saves data to localStorage on completion', async () => {
    const setItemSpy = jest.spyOn(Storage.prototype, 'setItem')
    render(<OnboardingFlow onComplete={mockOnComplete} />)
    
    // Navigate to end and complete
    const nextButton = screen.getByText('Next')
    for (let i = 0; i < 5; i++) {
      fireEvent.click(nextButton)
    }
    
    const completeButton = screen.getByText('Complete Setup')
    fireEvent.click(completeButton)
    
    await waitFor(() => {
      expect(setItemSpy).toHaveBeenCalledWith('onboardingComplete', 'true')
      expect(setItemSpy).toHaveBeenCalledWith('userPreferences', expect.any(String))
    })
  })
})