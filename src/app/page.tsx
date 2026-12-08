"use client";
import { motion } from "framer-motion";
import Link from "next/link";
import {
  ArrowRight,
  Clock,
  MapPin,
  Instagram,
  Facebook,
} from "lucide-react";
import Image from "next/image";
import ScrollSequence from "@/components/animations/ScrollSequence";
import HomepageDealsSection from "@/components/home/HomepageDealsSection";

export default function HomePage() {
  return (
    <div className="min-h-screen" style={{ background: "var(--bg-body)" }}>
      {/* Apple-Style Sticky Hero Section */}
      <section className="relative min-h-[160vh] lg:h-[180vh]">
        {/* Ambient radial backdrop */}
        <div className="absolute inset-0 pointer-events-none -z-20 bg-[radial-gradient(circle_at_70%_50%,_rgba(20,10,5,0.22)_0%,_rgba(0,0,0,0)_60%)]" />

        {/* Sticky Hero Viewport */}
        <div className="sticky top-0 w-full min-h-[100dvh] flex items-center overflow-hidden pt-28 pb-12 lg:pt-32 lg:pb-16">
          <div className="page-container grid grid-cols-1 lg:grid-cols-12 items-center gap-10 lg:gap-12 w-full">
            <motion.div
              initial={{ opacity: 0, x: -40 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
              className="lg:col-span-6 text-center lg:text-left z-10 flex flex-col items-center lg:items-start"
            >
              <div
                className="inline-flex items-center justify-center gap-2.5 px-5 py-2 rounded-full mb-6 shadow-sm"
                style={{
                  background: "var(--bg-elevated)",
                  border: "1px solid var(--border)",
                }}
              >
                <span className="w-2 h-2 rounded-full bg-primary animate-pulse shrink-0" />
                <span className="text-[10px] md:text-[11px] font-black tracking-[0.2em] uppercase opacity-80">
                  Fitzrovia&apos;s Legendary Pizzeria
                </span>
              </div>

              <h1 className="text-4xl sm:text-6xl lg:text-7xl xl:text-[84px] font-[950] leading-[0.95] mb-6 tracking-tight shrink-0">
                CRAFTED
                <br />
                <span className="text-primary italic">BY HEART.</span>
              </h1>

              <p className="text-base sm:text-lg md:text-xl font-medium leading-relaxed opacity-75 italic font-serif max-w-lg mb-8">
                &ldquo;The People&apos;s Pizzeria. Serving fresh, handmade pizza
                to Londoners since 1999.&rdquo;
              </p>

              <div className="flex flex-col sm:flex-row flex-wrap gap-4 justify-center lg:justify-start w-full sm:w-auto mb-10">
                <Link href="/menu" className="w-full sm:w-auto">
                  <motion.button
                    whileHover={{ scale: 1.04, y: -3 }}
                    whileTap={{ scale: 0.96 }}
                    className="btn-primary w-full sm:w-auto text-sm md:text-base px-8 py-4 md:px-10 md:py-5"
                  >
                    ORDER NOW
                    <ArrowRight size={18} className="inline" />
                  </motion.button>
                </Link>
                <Link href="/about" className="w-full sm:w-auto">
                  <motion.button
                    whileHover={{ scale: 1.04, y: -3 }}
                    whileTap={{ scale: 0.96 }}
                    className="btn-primary w-full sm:w-auto text-sm md:text-base px-8 py-4 md:px-10 md:py-5"
                    style={{
                      background: "transparent",
                      color: "var(--text-heading)",
                      borderColor: "var(--border)",
                    }}
                  >
                    OUR STORY
                    <ArrowRight size={18} className="inline" />
                  </motion.button>
                </Link>
              </div>

              <div
                className="hidden sm:grid grid-cols-4 gap-6 lg:gap-8 pt-6 w-full max-w-xl"
                style={{ borderTop: "1px solid var(--border)" }}
              >
                {[
                  ["30 Min", "DELIVERY"],
                  ["4.9★", "RATING"],
                  ["Stone", "BAKED"],
                  ["20% Off", "DEALS"],
                ].map(([val, label]) => (
                  <div key={label} className="group text-center lg:text-left">
                    <p
                      className="text-xl lg:text-2xl font-black mb-1 group-hover:text-primary transition-colors"
                      style={{ color: "var(--text-heading)" }}
                    >
                      {val}
                    </p>
                    <p className="text-[10px] font-extrabold tracking-[0.25em] uppercase opacity-50 mb-0">
                      {label}
                    </p>
                  </div>
                ))}
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, scale: 0.85 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 1.2, ease: [0.16, 1, 0.3, 1] }}
              className="lg:col-span-6 relative w-full flex items-center justify-center"
            >
              <div className="relative w-full max-w-[340px] sm:max-w-[440px] lg:max-w-[540px] aspect-square mx-auto">
                <ScrollSequence
                  frameCount={240}
                  imagePrefix="/images/pizza-transition/ezgif-frame-"
                />
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Animated Deals, Discounted Pizzas & Savings Estimator */}
      <HomepageDealsSection />

      {/* About Section - ICCO Style */}
      <section
        className="section-padding overflow-hidden"
        style={{ background: "var(--bg-elevated)" }}
      >
        <div className="page-container">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-20 items-center">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              whileInView={{ opacity: 1, scale: 1 }}
              viewport={{ once: true }}
              className="lg:col-span-5 relative shadow-2xl overflow-hidden rounded-[32px] md:rounded-[48px] p-8 sm:p-12"
              style={{
                background: "var(--bg-card)",
                border: "1px solid var(--border)",
              }}
            >
              <div className="flex flex-col items-center text-center gap-5 relative z-10 w-full">
                <div className="flex flex-col items-center gap-2">
                  <div className="w-8 h-1 bg-primary mb-1 rounded-full" />
                  <span className="section-tag w-fit text-[10px] md:text-xs tracking-[0.3em] font-black uppercase py-1 px-3 mb-0">
                    ESTABLISHMENT
                  </span>
                </div>

                <h2 className="text-3xl sm:text-4xl md:text-5xl font-[1000] leading-[1.0] tracking-tighter uppercase italic flex flex-col items-center">
                  THE PEOPLE&apos;S
                  <span className="text-primary NOT-italic block">
                    PIZZERIA
                  </span>
                </h2>

                <div className="w-[50%] h-px bg-gradient-to-r from-transparent via-primary/40 to-transparent" />

                <div className="space-y-4">
                  <p className="text-base sm:text-lg font-black leading-snug tracking-tight opacity-90 italic">
                    &ldquo;London&apos;s original stone-baked spot. Crafted with
                    soul in Fitzrovia since 1999.&rdquo;
                  </p>
                  <p className="text-sm sm:text-base leading-relaxed opacity-70 font-medium">
                    Today, our family has grown, but our values remain the same.
                    Fresh dough made daily, the finest ingredients, and an open
                    kitchen where you can watch the magic happen.
                  </p>
                </div>

                <Link href="/about" className="pt-2">
                  <motion.button
                    whileHover={{ scale: 1.05, y: -3 }}
                    whileTap={{ scale: 0.95 }}
                    className="btn-primary text-sm px-8 py-4"
                  >
                    EXPLORE OUR STORY <ArrowRight size={18} className="inline" />
                  </motion.button>
                </Link>
              </div>
            </motion.div>

            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-6 sm:gap-8">
              <motion.div
                initial={{ opacity: 0, y: 40 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                className="aspect-[4/3] sm:aspect-[4/5] rounded-[32px] overflow-hidden relative shadow-xl"
              >
                <Image
                  src="/images/pizzas/artisan-bakery.jpg"
                  alt="Artisan Bakery"
                  fill
                  className="object-cover hover:scale-110 transition-transform duration-1000"
                />
              </motion.div>
              <motion.div
                initial={{ opacity: 0, y: 40 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: 0.15 }}
                className="aspect-[4/3] sm:aspect-[4/5] rounded-[32px] overflow-hidden relative shadow-xl sm:translate-y-10"
              >
                <Image
                  src="/images/pizzas/fresh-prep.jpg"
                  alt="Fresh Prep"
                  fill
                  className="object-cover hover:scale-110 transition-transform duration-1000"
                />
              </motion.div>
            </div>
          </div>
        </div>
      </section>

      {/* Locations Section - ICCO Landmarks */}
      <section className="section-padding">
        <div className="page-container">
          <div className="text-center mb-16 lg:mb-20">
            <motion.span
              initial={{ opacity: 0 }}
              whileInView={{ opacity: 1 }}
              viewport={{ once: true }}
              className="section-tag mb-4"
            >
              OUR REALM
            </motion.span>
            <h2 className="text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-[950] tracking-tighter uppercase italic leading-[0.95]">
              WHERE TO <span className="text-primary NOT-italic">FIND US</span>
            </h2>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {[
              {
                name: "FITZROVIA",
                address: "46 Goodge Street, London",
                hours: "SUN-WED: 10AM-11PM",
                image: "/images/pizzas/fitzrovia.jpg",
              },
              {
                name: "SOHO",
                address: "23-24 Greek Street, London",
                hours: "OPEN UNTIL 3:30AM (FRI-SAT)",
                image: "/images/pizzas/soho.jpg",
              },
              {
                name: "CAMDEN",
                address: "21a Camden High St, London",
                hours: "DAILY: 11AM - LATE",
                image: "/images/pizzas/camden.jpg",
              },
            ].map((loc, i) => (
              <motion.div
                key={loc.name}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1 }}
                whileHover={{ y: -10 }}
                className="group relative flex flex-col justify-between bg-elevated border border-border rounded-[36px] overflow-hidden shadow-xl pb-8"
              >
                <div className="w-full">
                  <div className="relative w-full h-64 sm:h-72 overflow-hidden bg-black">
                    <Image
                      src={loc.image}
                      alt={loc.name}
                      fill
                      className="object-cover group-hover:scale-110 transition-transform duration-1000"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                  </div>

                  <div className="px-6 pt-7 text-center">
                    <h3 className="text-2xl sm:text-3xl font-black mb-4 uppercase tracking-tighter">
                      {loc.name}
                    </h3>
                    <div className="flex flex-col items-center gap-2.5 opacity-80 mb-6">
                      <div className="flex items-center gap-2 text-sm font-bold text-center">
                        <MapPin size={16} className="text-primary shrink-0" />
                        <span>{loc.address}</span>
                      </div>
                      <div className="flex items-center gap-2 text-sm font-bold text-center">
                        <Clock size={16} className="text-secondary shrink-0" />
                        <span>{loc.hours}</span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="flex justify-center">
                  <Link href="/locations">
                    <motion.button
                      whileHover={{ scale: 1.08 }}
                      whileTap={{ scale: 0.95 }}
                      className="bg-primary text-white p-4 rounded-2xl shadow-lg cursor-pointer"
                      aria-label={`View ${loc.name} location`}
                    >
                      <ArrowRight size={22} />
                    </motion.button>
                  </Link>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Newsletter / Social Feed */}
      <section className="pb-20">
        <div
          className="page-container rounded-[36px] sm:rounded-[56px] overflow-hidden relative py-14 sm:py-20 px-6 sm:px-14"
          style={{
            background: "var(--bg-elevated)",
            border: "1px solid var(--border)",
          }}
        >
          <div className="absolute top-0 right-0 w-[50%] h-full bg-primary/10 blur-[150px] pointer-events-none" />

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-16 items-center relative z-10">
            <motion.div
              initial={{ opacity: 0, x: -30 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
            >
              <span className="section-tag !text-white !bg-primary border border-white/20 mb-6">
                LEGENDARY VIBES
              </span>
              <h2
                className="text-4xl sm:text-5xl lg:text-7xl font-[950] mb-6 leading-[0.9] tracking-tighter uppercase italic"
                style={{ color: "var(--text-heading)" }}
              >
                JOIN THE
                <br />
                <span className="text-primary NOT-italic underline decoration-border/30 decoration-4 underline-offset-[10px]">
                  FAMILY
                </span>
              </h2>
              <p
                className="text-base sm:text-lg opacity-70 mb-8 leading-relaxed max-w-md"
                style={{ color: "var(--text-body)" }}
              >
                Follow our journey and tag us in your slices. We feature the
                best community shots weekly.
              </p>
              <div className="flex gap-5">
                {[Instagram, Facebook].map((Icon, idx) => (
                  <motion.button
                    key={idx}
                    whileHover={{
                      scale: 1.08,
                      backgroundColor: "var(--primary)",
                    }}
                    className="w-16 h-16 rounded-2xl flex items-center justify-center bg-card transition-all border border-border shadow-md cursor-pointer"
                    style={{ color: "var(--text-heading)" }}
                  >
                    <Icon size={26} />
                  </motion.button>
                ))}
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, scale: 0.94 }}
              whileInView={{ opacity: 1, scale: 1 }}
              viewport={{ once: true }}
              className="relative aspect-square max-w-[480px] w-full mx-auto rounded-[40px] overflow-hidden shadow-2xl border border-white/10"
            >
              <Image
                src="/images/pizzas/social-wall.jpg"
                alt="Social Feed"
                fill
                className="object-cover opacity-85 hover:opacity-100 transition-opacity duration-700"
              />
              <div className="absolute inset-x-4 sm:inset-x-6 bottom-4 sm:bottom-6 p-5 sm:p-8 bg-black/85 backdrop-blur-2xl rounded-[24px] sm:rounded-[32px] border border-white/10 z-20">
                <span className="text-lg sm:text-2xl font-[950] italic tracking-tighter block mb-1 uppercase text-white leading-tight break-words">
                  #THEPEOPLESPIZZERIA
                </span>
                <p className="text-white/50 font-black uppercase tracking-[0.2em] text-[9px] sm:text-[10px] mb-0">
                  FEATURED POST BY @PARADISE_LOVER
                </p>
              </div>
            </motion.div>
          </div>
        </div>
      </section>
    </div>
  );
}
