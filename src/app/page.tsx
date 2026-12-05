import CallToAction from "./_components/call-to-action";
import Features from "./_components/features";
import HowItWorks from "./_components/how-it-works";
import LandingHero from "./_components/landing-hero";

export default function Page() {
  return (
    <main className="flex-1">
      <LandingHero />
      <HowItWorks />
      <Features />
      <CallToAction />
    </main>
  );
}
