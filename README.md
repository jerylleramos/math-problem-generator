# Math Problem Generator - Developer Assessment Starter Kit

## Overview

This is a starter kit for building an AI-powered math problem generator application. The goal is to create a standalone prototype that uses AI to generate math word problems suitable for Primary 5 students, saves the problems and user submissions to a database, and provides personalized feedback.

## Tech Stack

- **Frontend Framework**: Next.js 14 (App Router)
- **Language**: TypeScript
- **Styling**: Tailwind CSS
- **Database**: Neon (serverless Postgres; originally Supabase, moved because idle free Supabase projects are paused)
- **AI Integration**: Google Generative AI (Gemini)

## Setup Instructions

### 1. Clone the Repository

```bash
git clone <your-repo-url>
cd math-problem-generator
```

### 2. Create a Neon Database

1. In your Vercel project, open Storage → Create → Neon (free plan). Vercel adds `MATH_PROB_GENDB_DATABASE_URL` (the integration prefixes it with the store name) to the project's environment variables.
2. Or create a project at [https://neon.com](https://neon.com) and copy its connection string.

### 3. Set Up Database Tables

1. In the Neon console, open the SQL Editor
2. Copy and paste the contents of `database.sql` (safe to run more than once)
3. Click "Run" to create the tables

### 4. Get Google API Key

1. Go to [Google AI Studio](https://makersuite.google.com/app/apikey)
2. Create a new API key for Gemini

### 5. Configure Environment Variables

1. Copy `.env.local.example` to `.env.local`:
   ```bash
   cp .env.local.example .env.local
   ```
2. Edit `.env.local` and add your actual keys:
   ```
   MATH_PROB_GENDB_DATABASE_URL=your_neon_connection_string
   GOOGLE_API_KEY=your_actual_google_api_key
   ```

### 6. Install Dependencies

```bash
npm install
```

### 7. Run the Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## Your Task

### 1. Implement Frontend Logic (`app/page.tsx`)

Complete the TODO sections in the main page component:

- **generateProblem**: Call your API route to generate a new math problem
- **submitAnswer**: Submit the user's answer and get feedback

### 2. Create Backend API Route (`app/api/math-problem/route.ts`)

Create a new API route that handles:

#### POST /api/math-problem (Generate Problem)
- Use Google's Gemini AI to generate a math word problem
- The AI should return JSON with:
  ```json
  {
    "problem_text": "A bakery sold 45 cupcakes...",
    "final_answer": 15
  }
  ```
- Save the problem to `math_problem_sessions` table
- Return the problem and session ID to the frontend

#### POST /api/math-problem/submit (Submit Answer)
- Receive the session ID and user's answer
- Check if the answer is correct
- Use AI to generate personalized feedback based on:
  - The original problem
  - The correct answer
  - The user's answer
  - Whether they got it right or wrong
- Save the submission to `math_problem_submissions` table
- Return the feedback and correctness to the frontend

### 3. Requirements Checklist

- [ ] AI generates appropriate Primary 5 level math problems
- [ ] Problems and answers are saved to the database
- [ ] User submissions are saved with feedback
- [ ] AI generates helpful, personalized feedback
- [ ] UI is clean and mobile-responsive
- [ ] Error handling for API failures
- [ ] Loading states during API calls

## Deployment

### Deploy to Vercel

1. Push your code to GitHub
2. Go to [Vercel](https://vercel.com) and import your repository
3. Add your environment variables in Vercel's project settings
4. Deploy!

## Assessment Submission

When submitting your assessment, provide:

1. **GitHub Repository URL**: Make sure it's public
2. **Live Demo URL**: Your Vercel deployment
3. **Database Credentials**: share them privately with reviewers if needed; never commit them to the repository.

## Implementation Notes

*Please fill in this section with any important notes about your implementation, design decisions, challenges faced, or features you're particularly proud of.*

### My Implementation:

- **Database Controller Pattern**  
  I created `mathProblemController.ts` to handle all database operations. It has clean methods for `createSession`, `getSessionById`, and `createSubmission`. This makes the code easier to maintain and avoids repeating code.  

- **Smart Answer Validation**  
  I added a numerical comparison with tolerance using  
  `Math.abs(Number(user_answer) - Number(session.correct_answer)) < 0.0001`.  
  This makes sure floating-point answers are checked more accurately.  

- **Tailwind Setup Issues**  
  At first, I had problems with PostCSS and Tailwind setup. I fixed it by properly configuring `postcss.config.js` with the right plugins and making sure `globals.css` has the correct order of `@tailwind` directives instead of using `@import`.  

- **Clean UI Layout**  
  I arranged the UI with a clear structure. There’s a main card for generating problems, then the problem display, and finally the form for submission. Everything is centered and spaced well using Tailwind’s container and flex utilities.  

- **Gradient Button Design**  
  I styled the buttons with gradient backgrounds and added hover and disabled states using Tailwind classes like `bg-gradient-to-r from-sky-500 to-blue-500`.  

- **Error Handling Flow**  
  I improved error handling in the controller by returning specific messages and proper HTTP status codes. This way, the frontend gets clear feedback when something goes wrong.  

- **Form Validation**  
  I also added form validation for number inputs. It checks the type and range before submission so invalid answers won’t be sent.

- **Database Migration (December 2026)**  
  Moved from Supabase to Neon Postgres after the idle free Supabase project was paused and the demo stopped working. All queries are parameterised SQL in `mathProblemController.ts`. The score is now computed live (the old materialized view was never refreshed), and unknown session IDs return 404.

## Additional Features (Optional)

If you have time, consider adding:

- [ ] Difficulty levels (Easy/Medium/Hard)
- [ ] Problem history view
- [ ] Score tracking
- [ ] Different problem types (addition, subtraction, multiplication, division)
- [ ] Hints system
- [ ] Step-by-step solution explanations

---

Good luck with your assessment! 🎯