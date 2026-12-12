import {
  Faq,
  Features,
  FinalCta,
  HowItWorks,
  WhyTokenWise,
} from "@/components/landing/sections";
import { Hero } from "@/components/landing/hero";

export default function HomePage() {
  return (
    <>
      <Hero />
      <HowItWorks />
      <Features />
      <WhyTokenWise />
      <Faq />
      <FinalCta />
    </>
  );
}
