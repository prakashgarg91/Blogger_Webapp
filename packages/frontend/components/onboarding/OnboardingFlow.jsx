import React, { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { 
  ArrowRight, ArrowLeft, Check, BookOpen, 
  Settings, Users, Zap, Target, Play,
  Sparkles, Globe, BarChart3
} from 'lucide-react'
import { Card, CardContent } from '../ui/Card'
import { Button } from '../ui/Button'
import { Input } from '../ui/Input'
import { Select } from '../ui/Select'
import { Checkbox } from '../ui/Checkbox'
import { useAuth } from '../../hooks/useAuth'

const OnboardingFlow = ({ onComplete }) => {
  const { user } = useAuth()
  const [currentStep, setCurrentStep] = useState(0)
  const [userData, setUserData] = useState({
    firstName: user?.name?.split(' ')[0] || '',
    lastName: user?.name?.split(' ')[1] || '',
    role: '',
    goals: [],
    blogType: '',
    experience: '',
    features: [],
    preferences: {
      notifications: true,
      darkMode: false,
      autoSave: true
    }
  })

  const steps = [
    {
      id: 'welcome',
      title: 'Welcome to Blogger Manager!',
      subtitle: 'Let\'s get you set up for success',
      icon: Sparkles,
      component: WelcomeStep
    },
    {
      id: 'profile',
      title: 'Tell us about yourself',
      subtitle: 'Help us personalize your experience',
      icon: Users,
      component: ProfileStep
    },
    {
      id: 'goals',
      title: 'What are your goals?',
      subtitle: 'Select what you want to achieve',
      icon: Target,
      component: GoalsStep
    },
    {
      id: 'features',
      title: 'Choose your features',
      subtitle: 'Pick the tools you\'ll use most',
      icon: Zap,
      component: FeaturesStep
    },
    {
      id: 'preferences',
      title: 'Set your preferences',
      subtitle: 'Customize your workspace',
      icon: Settings,
      component: PreferencesStep
    },
    {
      id: 'complete',
      title: 'You\'re all set!',
      subtitle: 'Welcome to your new blogging workspace',
      icon: Check,
      component: CompleteStep
    }
  ]

  const nextStep = () => {
    if (currentStep < steps.length - 1) {
      setCurrentStep(currentStep + 1)
    } else {
      completeOnboarding()
    }
  }

  const prevStep = () => {
    if (currentStep > 0) {
      setCurrentStep(currentStep - 1)
    }
  }

  const completeOnboarding = async () => {
    try {
      // Save user preferences
      localStorage.setItem('onboardingComplete', 'true')
      localStorage.setItem('userPreferences', JSON.stringify(userData))
      
      // Trigger completion callback
      if (onComplete) {
        onComplete(userData)
      }
    } catch (error) {
      console.error('Failed to complete onboarding:', error)
    }
  }

  const updateUserData = (data) => {
    setUserData(prev => ({ ...prev, ...data }))
  }

  const StepProgress = () => (
    <div className="flex items-center justify-center space-x-2 mb-8">
      {steps.map((step, index) => (
        <div key={step.id} className="flex items-center">
          <div
            className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium transition-colors ${
              index === currentStep
                ? 'bg-blue-600 text-white'
                : index < currentStep
                ? 'bg-green-600 text-white'
                : 'bg-gray-200 text-gray-600'
            }`}
          >
            {index < currentStep ? (
              <Check className="w-4 h-4" />
            ) : (
              index + 1
            )}
          </div>
          {index < steps.length - 1 && (
            <div
              className={`w-16 h-0.5 mx-2 transition-colors ${
                index < currentStep ? 'bg-green-600' : 'bg-gray-200'
              }`}
            />
          )}
        </div>
      ))}
    </div>
  )

  const currentStepData = steps[currentStep]
  const StepComponent = currentStepData.component

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 flex items-center justify-center p-4">
      <div className="w-full max-w-2xl">
        <StepProgress />
        
        <AnimatePresence mode="wait">
          <motion.div
            key={currentStep}
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            transition={{ duration: 0.3 }}
          >
            <Card className="shadow-xl">
              <CardContent className="p-8">
                <div className="text-center mb-8">
                  <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
                    <currentStepData.icon className="w-8 h-8 text-blue-600" />
                  </div>
                  <h1 className="text-2xl font-bold text-gray-900 mb-2">
                    {currentStepData.title}
                  </h1>
                  <p className="text-gray-600">{currentStepData.subtitle}</p>
                </div>

                <StepComponent
                  userData={userData}
                  updateUserData={updateUserData}
                  onNext={nextStep}
                />

                <div className="flex justify-between mt-8">
                  <Button
                    variant="outline"
                    onClick={prevStep}
                    disabled={currentStep === 0}
                    className="flex items-center"
                  >
                    <ArrowLeft className="w-4 h-4 mr-2" />
                    Previous
                  </Button>
                  
                  <Button
                    onClick={nextStep}
                    className="flex items-center"
                    disabled={currentStep === steps.length - 1}
                  >
                    {currentStep === steps.length - 2 ? 'Complete Setup' : 'Next'}
                    <ArrowRight className="w-4 h-4 ml-2" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  )
}

const WelcomeStep = ({ userData }) => (
  <div className="text-center space-y-6">
    <div className="text-6xl mb-6">👋</div>
    <p className="text-lg text-gray-700 leading-relaxed">
      Welcome{userData.firstName ? `, ${userData.firstName}` : ''}! We're excited to help you create amazing content and grow your audience.
    </p>
    <div className="grid grid-cols-3 gap-4 mt-8">
      <div className="text-center p-4 bg-blue-50 rounded-lg">
        <BookOpen className="w-8 h-8 text-blue-600 mx-auto mb-2" />
        <div className="font-medium">Write</div>
        <div className="text-sm text-gray-600">Create amazing content</div>
      </div>
      <div className="text-center p-4 bg-green-50 rounded-lg">
        <BarChart3 className="w-8 h-8 text-green-600 mx-auto mb-2" />
        <div className="font-medium">Analyze</div>
        <div className="text-sm text-gray-600">Track performance</div>
      </div>
      <div className="text-center p-4 bg-purple-50 rounded-lg">
        <Globe className="w-8 h-8 text-purple-600 mx-auto mb-2" />
        <div className="font-medium">Grow</div>
        <div className="text-sm text-gray-600">Reach more readers</div>
      </div>
    </div>
  </div>
)

const ProfileStep = ({ userData, updateUserData }) => {
  const roles = [
    'Blogger',
    'Content Creator',
    'Marketing Professional',
    'Small Business Owner',
    'Student',
    'Other'
  ]

  const experiences = [
    'Just starting out',
    '1-2 years',
    '3-5 years',
    'More than 5 years'
  ]

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-4">
        <Input
          label="First Name"
          value={userData.firstName}
          onChange={(e) => updateUserData({ firstName: e.target.value })}
          placeholder="Enter your first name"
        />
        <Input
          label="Last Name"
          value={userData.lastName}
          onChange={(e) => updateUserData({ lastName: e.target.value })}
          placeholder="Enter your last name"
        />
      </div>
      
      <Select
        label="What's your role?"
        value={userData.role}
        onValueChange={(value) => updateUserData({ role: value })}
        placeholder="Select your role"
      >
        {roles.map(role => (
          <option key={role} value={role}>{role}</option>
        ))}
      </Select>
      
      <Select
        label="How much blogging experience do you have?"
        value={userData.experience}
        onValueChange={(value) => updateUserData({ experience: value })}
        placeholder="Select your experience level"
      >
        {experiences.map(exp => (
          <option key={exp} value={exp}>{exp}</option>
        ))}
      </Select>
    </div>
  )
}

const GoalsStep = ({ userData, updateUserData }) => {
  const goals = [
    { id: 'audience', label: 'Grow my audience', icon: Users },
    { id: 'engagement', label: 'Increase engagement', icon: BarChart3 },
    { id: 'monetize', label: 'Monetize my content', icon: Target },
    { id: 'brand', label: 'Build my personal brand', icon: Sparkles },
    { id: 'traffic', label: 'Drive more website traffic', icon: Globe },
    { id: 'consistency', label: 'Post more consistently', icon: Play }
  ]

  const toggleGoal = (goalId) => {
    const currentGoals = userData.goals || []
    const updatedGoals = currentGoals.includes(goalId)
      ? currentGoals.filter(g => g !== goalId)
      : [...currentGoals, goalId]
    updateUserData({ goals: updatedGoals })
  }

  return (
    <div className="space-y-4">
      <p className="text-gray-600 mb-6">Select all that apply (you can change these later):</p>
      
      <div className="grid grid-cols-2 gap-4">
        {goals.map(goal => (
          <div
            key={goal.id}
            onClick={() => toggleGoal(goal.id)}
            className={`p-4 border-2 rounded-lg cursor-pointer transition-all hover:shadow-md ${
              userData.goals?.includes(goal.id)
                ? 'border-blue-500 bg-blue-50'
                : 'border-gray-200 hover:border-gray-300'
            }`}
          >
            <div className="flex items-center space-x-3">
              <goal.icon className={`w-6 h-6 ${
                userData.goals?.includes(goal.id) ? 'text-blue-600' : 'text-gray-400'
              }`} />
              <span className="font-medium">{goal.label}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

const FeaturesStep = ({ userData, updateUserData }) => {
  const features = [
    { id: 'analytics', label: 'Analytics Dashboard', description: 'Track performance metrics' },
    { id: 'seo', label: 'SEO Optimization', description: 'Improve search rankings' },
    { id: 'social', label: 'Social Media Integration', description: 'Cross-post to platforms' },
    { id: 'automation', label: 'Publishing Automation', description: 'Schedule posts automatically' },
    { id: 'collaboration', label: 'Team Collaboration', description: 'Work with others' },
    { id: 'ai', label: 'AI Content Assistant', description: 'Get writing suggestions' }
  ]

  const toggleFeature = (featureId) => {
    const currentFeatures = userData.features || []
    const updatedFeatures = currentFeatures.includes(featureId)
      ? currentFeatures.filter(f => f !== featureId)
      : [...currentFeatures, featureId]
    updateUserData({ features: updatedFeatures })
  }

  return (
    <div className="space-y-4">
      <p className="text-gray-600 mb-6">Choose the features you're most interested in:</p>
      
      <div className="space-y-3">
        {features.map(feature => (
          <div
            key={feature.id}
            onClick={() => toggleFeature(feature.id)}
            className={`p-4 border-2 rounded-lg cursor-pointer transition-all hover:shadow-sm ${
              userData.features?.includes(feature.id)
                ? 'border-blue-500 bg-blue-50'
                : 'border-gray-200 hover:border-gray-300'
            }`}
          >
            <div className="flex items-center justify-between">
              <div>
                <div className="font-medium">{feature.label}</div>
                <div className="text-sm text-gray-600">{feature.description}</div>
              </div>
              <div className={`w-5 h-5 rounded border-2 flex items-center justify-center ${
                userData.features?.includes(feature.id)
                  ? 'border-blue-500 bg-blue-500'
                  : 'border-gray-300'
              }`}>
                {userData.features?.includes(feature.id) && (
                  <Check className="w-3 h-3 text-white" />
                )}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

const PreferencesStep = ({ userData, updateUserData }) => {
  const updatePreference = (key, value) => {
    updateUserData({
      preferences: {
        ...userData.preferences,
        [key]: value
      }
    })
  }

  return (
    <div className="space-y-6">
      <div className="space-y-4">
        <Checkbox
          checked={userData.preferences?.notifications}
          onCheckedChange={(checked) => updatePreference('notifications', checked)}
          label="Email notifications"
          description="Get notified about important updates and milestones"
        />
        
        <Checkbox
          checked={userData.preferences?.darkMode}
          onCheckedChange={(checked) => updatePreference('darkMode', checked)}
          label="Dark mode"
          description="Use dark theme for better low-light viewing"
        />
        
        <Checkbox
          checked={userData.preferences?.autoSave}
          onCheckedChange={(checked) => updatePreference('autoSave', checked)}
          label="Auto-save drafts"
          description="Automatically save your work as you type"
        />
      </div>
    </div>
  )
}

const CompleteStep = ({ userData }) => (
  <div className="text-center space-y-6">
    <div className="text-6xl mb-6">🎉</div>
    <p className="text-lg text-gray-700 leading-relaxed">
      Congratulations, {userData.firstName}! Your workspace is ready.
    </p>
    
    <div className="bg-blue-50 p-6 rounded-lg">
      <h3 className="font-semibold text-blue-900 mb-4">Your Setup Summary:</h3>
      <div className="text-left space-y-2 text-sm">
        <div><strong>Role:</strong> {userData.role}</div>
        <div><strong>Experience:</strong> {userData.experience}</div>
        <div><strong>Goals:</strong> {userData.goals?.length || 0} selected</div>
        <div><strong>Features:</strong> {userData.features?.length || 0} selected</div>
      </div>
    </div>
    
    <p className="text-gray-600">
      You can always update these preferences in your account settings.
    </p>
  </div>
)

export default OnboardingFlow