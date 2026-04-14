
export function getFullUrl(relativePath) {
  if (!relativePath) return null;
  
  const BASE_URL = process.env.BASE_URL || 'http://localhost:5000';
  const normalizedPath = relativePath.replace(/\\/g, '/'); 
  
  return `${BASE_URL}/${normalizedPath}`;
}

// //we Used in service 
// student_photo_url: getFullUrl(student.student_photo)


//used in admit card generate