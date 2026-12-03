import LatestBlog from "./LatestBlog";
import FeaturedServices from "./FeaturedServices";
import WhyChooseUs from "./WhyChooseUs";
import TechStack from "./TechStack";
import CTASection from "./CTASection";
import HomeFAQ from "./HomeFAQ";

const DeferredHomeSections = ({ initialPosts = [] }) => {
  return (
    <>
      <LatestBlog initialPosts={initialPosts} />
      <FeaturedServices />
      <WhyChooseUs />
      <TechStack />
      <CTASection />
      <HomeFAQ />
    </>
  );
};

export default DeferredHomeSections;
