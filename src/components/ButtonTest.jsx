import React, { useState } from 'react';
import { Button, IconButton, ButtonGroup } from './ui';
import { 
  Play, 
  Pause, 
  Square, 
  Save, 
  Download, 
  Upload, 
  Settings, 
  Home, 
  User, 
  Mail,
  Heart,
  Star,
  Trash2,
  Edit3
} from 'lucide-react';

const ButtonTest = () => {
  const [loadingStates, setLoadingStates] = useState({});
  const [clickCounts, setClickCounts] = useState({});

  const handleButtonClick = (buttonId) => {
    // Simulate loading
    setLoadingStates(prev => ({ ...prev, [buttonId]: true }));
    
    // Update click count
    setClickCounts(prev => ({ ...prev, [buttonId]: (prev[buttonId] || 0) + 1 }));
    
    // Simulate async operation
    setTimeout(() => {
      setLoadingStates(prev => ({ ...prev, [buttonId]: false }));
    }, 2000);
  };

  const simulateAllButtons = () => {
    const buttons = document.querySelectorAll('button, a[role="button"]');
    buttons.forEach((button, index) => {
      setTimeout(() => {
        if (!button.disabled) {
          // Simulate click with visual feedback
          button.style.transform = 'scale(0.95)';
          button.style.boxShadow = '0 2px 8px rgba(0, 0, 0, 0.2)';
          
          setTimeout(() => {
            button.click();
            button.style.transform = '';
            button.style.boxShadow = '';
          }, 100);
        }
      }, index * 200);
    });
  };

  return (
    <div className="p-8 space-y-8 bg-gray-50 min-h-screen">
      <div className="max-w-6xl mx-auto">
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-heading mb-4">
            Interactive Button Test Suite
          </h1>
          <p className="text-body text-lg mb-6">
            Comprehensive testing of all button interactions and states
          </p>
          <Button 
            onClick={simulateAllButtons}
            variant="primary"
            size="large"
            icon={<Play />}
            className="mb-4"
          >
            Simulate All Button Presses
          </Button>
        </div>

        {/* Button Variants */}
        <div className="card mb-8">
          <h2 className="text-2xl font-semibold mb-4">Button Variants</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {['primary', 'secondary', 'success', 'danger', 'warning', 'info', 'outline', 'ghost'].map(variant => (
              <Button
                key={variant}
                variant={variant}
                onClick={() => handleButtonClick(`variant-${variant}`)}
                loading={loadingStates[`variant-${variant}`]}
                className="capitalize"
              >
                {variant} ({clickCounts[`variant-${variant}`] || 0})
              </Button>
            ))}
          </div>
        </div>

        {/* Button Sizes */}
        <div className="card mb-8">
          <h2 className="text-2xl font-semibold mb-4">Button Sizes</h2>
          <div className="flex flex-wrap items-end gap-4">
            {['small', 'medium', 'large', 'xl'].map(size => (
              <Button
                key={size}
                size={size}
                onClick={() => handleButtonClick(`size-${size}`)}
                loading={loadingStates[`size-${size}`]}
                className="capitalize"
              >
                {size} ({clickCounts[`size-${size}`] || 0})
              </Button>
            ))}
          </div>
        </div>

        {/* Icon Buttons */}
        <div className="card mb-8">
          <h2 className="text-2xl font-semibold mb-4">Icon Buttons</h2>
          <div className="grid grid-cols-4 md:grid-cols-8 gap-4">
            {[
              { icon: <Play />, variant: 'primary', tooltip: 'Play' },
              { icon: <Pause />, variant: 'secondary', tooltip: 'Pause' },
              { icon: <Square />, variant: 'danger', tooltip: 'Stop' },
              { icon: <Save />, variant: 'success', tooltip: 'Save' },
              { icon: <Download />, variant: 'info', tooltip: 'Download' },
              { icon: <Upload />, variant: 'warning', tooltip: 'Upload' },
              { icon: <Settings />, variant: 'outline', tooltip: 'Settings' },
              { icon: <Home />, variant: 'ghost', tooltip: 'Home' },
            ].map((btn, index) => (
              <IconButton
                key={index}
                variant={btn.variant}
                onClick={() => handleButtonClick(`icon-${index}`)}
                loading={loadingStates[`icon-${index}`]}
                tooltip={`${btn.tooltip} (${clickCounts[`icon-${index}`] || 0})`}
              >
                {btn.icon}
              </IconButton>
            ))}
          </div>
        </div>

        {/* Buttons with Icons */}
        <div className="card mb-8">
          <h2 className="text-2xl font-semibold mb-4">Buttons with Icons</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {[
              { icon: <User />, text: 'Profile', variant: 'primary' },
              { icon: <Mail />, text: 'Messages', variant: 'secondary' },
              { icon: <Heart />, text: 'Favorites', variant: 'danger' },
              { icon: <Star />, text: 'Rate', variant: 'warning' },
              { icon: <Download />, text: 'Download', variant: 'info' },
              { icon: <Trash2 />, text: 'Delete', variant: 'outline' },
            ].map((btn, index) => (
              <Button
                key={index}
                variant={btn.variant}
                icon={btn.icon}
                onClick={() => handleButtonClick(`icon-text-${index}`)}
                loading={loadingStates[`icon-text-${index}`]}
              >
                {btn.text} ({clickCounts[`icon-text-${index}`] || 0})
              </Button>
            ))}
          </div>
        </div>

        {/* Button Groups */}
        <div className="card mb-8">
          <h2 className="text-2xl font-semibold mb-4">Button Groups</h2>
          <div className="space-y-4">
            <div>
              <h3 className="text-lg font-medium mb-2">Horizontal Group</h3>
              <ButtonGroup orientation="horizontal" variant="outline">
                <Button onClick={() => handleButtonClick('group-1-1')}>
                  Left ({clickCounts['group-1-1'] || 0})
                </Button>
                <Button onClick={() => handleButtonClick('group-1-2')}>
                  Middle ({clickCounts['group-1-2'] || 0})
                </Button>
                <Button onClick={() => handleButtonClick('group-1-3')}>
                  Right ({clickCounts['group-1-3'] || 0})
                </Button>
              </ButtonGroup>
            </div>
            
            <div>
              <h3 className="text-lg font-medium mb-2">Vertical Group</h3>
              <ButtonGroup orientation="vertical" variant="primary" size="small">
                <Button onClick={() => handleButtonClick('group-2-1')}>
                  Top ({clickCounts['group-2-1'] || 0})
                </Button>
                <Button onClick={() => handleButtonClick('group-2-2')}>
                  Middle ({clickCounts['group-2-2'] || 0})
                </Button>
                <Button onClick={() => handleButtonClick('group-2-3')}>
                  Bottom ({clickCounts['group-2-3'] || 0})
                </Button>
              </ButtonGroup>
            </div>
          </div>
        </div>

        {/* Button States */}
        <div className="card mb-8">
          <h2 className="text-2xl font-semibold mb-4">Button States</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <h3 className="text-lg font-medium mb-2">Normal</h3>
              <Button onClick={() => handleButtonClick('state-normal')}>
                Normal State ({clickCounts['state-normal'] || 0})
              </Button>
            </div>
            
            <div>
              <h3 className="text-lg font-medium mb-2">Loading</h3>
              <Button loading={true}>
                Loading State
              </Button>
            </div>
            
            <div>
              <h3 className="text-lg font-medium mb-2">Disabled</h3>
              <Button disabled={true}>
                Disabled State
              </Button>
            </div>
          </div>
        </div>

        {/* Full Width Buttons */}
        <div className="card mb-8">
          <h2 className="text-2xl font-semibold mb-4">Full Width Buttons</h2>
          <div className="space-y-3">
            <Button 
              fullWidth 
              variant="primary" 
              size="large"
              onClick={() => handleButtonClick('full-primary')}
              loading={loadingStates['full-primary']}
            >
              Primary Full Width ({clickCounts['full-primary'] || 0})
            </Button>
            <Button 
              fullWidth 
              variant="outline" 
              onClick={() => handleButtonClick('full-outline')}
              loading={loadingStates['full-outline']}
            >
              Outline Full Width ({clickCounts['full-outline'] || 0})
            </Button>
          </div>
        </div>

        {/* Interactive Demo */}
        <div className="card">
          <h2 className="text-2xl font-semibold mb-4">Interactive Demo</h2>
          <div className="bg-gradient-to-r from-blue-50 to-purple-50 p-6 rounded-lg">
            <p className="text-center text-lg mb-6">
              Click any button to see the ripple effect and state changes in action!
            </p>
            <div className="flex flex-wrap justify-center gap-4">
              <Button 
                variant="primary" 
                icon={<Edit3 />}
                onClick={() => handleButtonClick('demo-edit')}
                loading={loadingStates['demo-edit']}
              >
                Edit ({clickCounts['demo-edit'] || 0})
              </Button>
              <Button 
                variant="success" 
                icon={<Save />}
                onClick={() => handleButtonClick('demo-save')}
                loading={loadingStates['demo-save']}
              >
                Save ({clickCounts['demo-save'] || 0})
              </Button>
              <Button 
                variant="danger" 
                icon={<Trash2 />}
                onClick={() => handleButtonClick('demo-delete')}
                loading={loadingStates['demo-delete']}
              >
                Delete ({clickCounts['demo-delete'] || 0})
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ButtonTest;