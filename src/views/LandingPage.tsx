import React from 'react';
import { useData } from '../context/DataContext';
import type { UserRole } from '../types/ecosync';
import { HeroSection } from '../components/landing/HeroSection';
import { VisionMissionSection } from '../components/landing/VisionMissionSection';
import { HowItWorksStoryboard } from '../components/landing/HowItWorksStoryboard';
import { CalculatorSection } from '../components/landing/CalculatorSection';
import { RoleJourneySection } from '../components/landing/RoleJourneySection';
import { CommunityInviteStrip } from '../components/landing/CommunityInviteStrip';
import { FaqSection } from '../components/landing/FaqSection';
import { LiveImpactLedger } from '../components/landing/LiveImpactLedger';
import { FinalCtaFooter } from '../components/landing/FinalCtaFooter';

interface LandingPageProps {
  onNavigate: (view: string) => void;
  onEnterDemo: () => void;
  onSignupWithRole: (role: Exclude<UserRole, 'Admin' | 'Verifier'>) => void;
}

export const LandingPage: React.FC<LandingPageProps> = ({
  onNavigate,
  onEnterDemo,
  onSignupWithRole,
}) => {
  const { enterDemoMode } = useData();

  const handleLaunchDemo = () => {
    enterDemoMode('Organization');
    onEnterDemo();
  };

  return (
    <div className="w-full">
      <HeroSection onLaunchDemo={handleLaunchDemo} />
      <VisionMissionSection />
      <HowItWorksStoryboard />
      <CalculatorSection onNavigate={onNavigate} />
      <RoleJourneySection
        onSignupWithRole={onSignupWithRole}
        onLaunchDemo={handleLaunchDemo}
      />
      <CommunityInviteStrip />
      <FaqSection />
      <LiveImpactLedger onLaunchDemo={handleLaunchDemo} />
      <FinalCtaFooter
        onCreateAccount={() => onSignupWithRole('Organization')}
        onLaunchDemo={handleLaunchDemo}
      />
    </div>
  );
};
