
import React from 'react';

const FreeTierBenefits: React.FC = () => {
  const benefits = [
    {
      icon: "🔒",
      title: "End-to-end encryption",
      description: "Enterprise-grade security, always free",
      highlight: true
    },
    {
      icon: "📱",
      title: "Full mobile experience",
      description: "All features available on iOS & Android",
      highlight: true
    },
    {
      icon: "✨",
      title: "Gentle daily reminders",
      description: "Optional notifications to check in",
      highlight: false
    },
    {
      icon: "🌿",
      title: "Unlimited observations",
      description: "Log as much as you want, always",
      highlight: true
    },
    {
      icon: "📊",
      title: "30-day pattern view",
      description: "See your recent rhythms clearly",
      highlight: true
    },
    {
      icon: "💝",
      title: "No ads, ever",
      description: "We never show ads or sell your data",
      highlight: true
    }
  ];
  
  return (
    <div className="py-12 px-4 glass-card">
      <div className="max-w-4xl mx-auto">
        <h2 className="text-3xl font-serif text-center mb-12" style={{ color: '#4a3f6b' }}>
          What's included, always free
        </h2>
        
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {benefits.map((benefit, index) => (
            <div
              key={index}
              className={`p-6 rounded-xl transition-all duration-300 ${benefit.highlight 
                ? 'glass-card-strong hover:shadow-glow' 
                : 'glass-card'}`}
              style={benefit.highlight ? {
                background: 'linear-gradient(145deg, rgba(255,255,255,0.8) 0%, rgba(168, 85, 247, 0.05) 100%)'
              } : {}}
            >
              <div className="text-3xl mb-4">{benefit.icon}</div>
              <h3 className="text-lg font-medium mb-2" style={{ color: '#4a3f6b' }}>
                {benefit.title}
              </h3>
              <p className="text-sm" style={{ color: '#6b5b8a' }}>{benefit.description}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default FreeTierBenefits;
