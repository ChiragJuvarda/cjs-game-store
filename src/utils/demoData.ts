// Demo user data for testing
export const createDemoUser = () => {
  const demoUser = {
    id: 'demo-user-1',
    username: 'demo',
    email: 'demo@example.com',
    password: 'demo123',
    gamesPlayed: 5,
    highScores: {
      snake: 150
    },
    achievements: ['First Game', 'Score Hunter'],
    joinDate: new Date('2024-01-01').toISOString()
  };

  // Get existing users or create empty array
  const users = JSON.parse(localStorage.getItem('gameStoreUsers') || '[]');
  
  // Check if demo user already exists
  const existingDemo = users.find((u: any) => u.email === 'demo@example.com');
  
  if (!existingDemo) {
    users.push(demoUser);
    localStorage.setItem('gameStoreUsers', JSON.stringify(users));
    console.log('Demo user created successfully!');
  }
  
  return demoUser;
};

// Initialize demo user when module loads (only in development)
if (process.env.NODE_ENV === 'development') {
  // Wait for localStorage to be available
  setTimeout(() => {
    createDemoUser();
  }, 100);
}