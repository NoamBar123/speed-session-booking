import Navbar from "@/components/Navbar";
import Hero from "@/components/Hero";
import About from "@/components/About";
import Gallery from "@/components/Gallery";
import Events from "@/components/Events";
import Reviews from "@/components/Reviews";
import Contact from "@/components/Contact";
import Footer from "@/components/Footer";
import MobileStickyCTA from "@/components/MobileStickyCTA";

const Index = () => {
  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="pb-24 md:pb-0">
        <Hero />
        <About />
        <Gallery />
        <Events />
        <Reviews />
        <Contact />
      </main>
      <Footer />
      <MobileStickyCTA />
    </div>
  );
};

export default Index;
