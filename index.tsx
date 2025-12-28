
import React from 'react';
import ReactDOM from 'react-dom/client';

console.log('🚀 index.tsx loaded - START');
console.log('React:', React);
console.log('ReactDOM:', ReactDOM);

// Simple test component
function TestApp() {
  console.log('TestApp rendering');
  return (
    <div style={{ padding: '20px', fontSize: '24px', fontWeight: 'bold' }}>
      <h1>TEST - If you see this, React is working!</h1>
      <p>Phase 2 Implementation Test</p>
    </div>
  );
}

console.log('📍 Looking for root element...');
const rootElement = document.getElementById('root');
console.log('Root element:', rootElement);

if (!rootElement) {
  console.error('❌ No root element found!');
  throw new Error("Could not find root element to mount to");
}

console.log('✨ Creating React root...');
const root = ReactDOM.createRoot(rootElement);

console.log('🎨 Rendering TestApp...');
root.render(
  <React.StrictMode>
    <TestApp />
  </React.StrictMode>
);

console.log('✅ Render complete!');
