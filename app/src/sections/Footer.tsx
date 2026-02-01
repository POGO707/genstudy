import { GraduationCap } from 'lucide-react';

const Footer = () => {
  const footerLinks = [
    { label: 'Privacy', href: '#' },
    { label: 'Terms', href: '#' },
    { label: 'Support', href: '#' },
    { label: 'Contact', href: '#' },
  ];

  return (
    <footer className="relative w-full py-10 lg:py-12 border-t border-white/5 z-90">
      <div className="w-full px-6 lg:px-12 xl:px-20">
        <div className="flex flex-col lg:flex-row items-center justify-between gap-6">
          {/* Logo */}
          <a href="#" className="flex items-center gap-2.5 group">
            <div className="w-9 h-9 rounded-xl bg-teal/10 flex items-center justify-center group-hover:bg-teal/20 transition-colors">
              <GraduationCap className="w-5 h-5 text-teal" />
            </div>
            <span className="font-heading font-semibold text-foreground text-sm">
              Gemini Smart Tutor AI
            </span>
          </a>

          {/* Links */}
          <div className="flex flex-wrap items-center justify-center gap-6 lg:gap-8">
            {footerLinks.map((link) => (
              <a
                key={link.label}
                href={link.href}
                className="text-sm text-muted-foreground hover:text-foreground transition-colors"
              >
                {link.label}
              </a>
            ))}
          </div>

          {/* Copyright */}
          <p className="text-xs text-muted-foreground/60">
            © Gemini Smart Tutor AI. All rights reserved.
          </p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
