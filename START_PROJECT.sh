#!/bin/bash

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

echo -e "${BLUE}========================================${NC}"
echo -e "${BLUE}  Ethical Gemini - Project Startup${NC}"
echo -e "${BLUE}========================================${NC}"
echo ""

# Check if OpenVoice backend is running
echo -e "${YELLOW}Checking OpenVoice backend...${NC}"
if curl -s http://localhost:7000/health > /dev/null 2>&1; then
    echo -e "${GREEN}✅ OpenVoice backend is running on http://localhost:7000${NC}"
else
    echo -e "${RED}❌ OpenVoice backend is NOT running${NC}"
    echo -e "${YELLOW}To start it, run in a new terminal:${NC}"
    echo -e "${BLUE}cd backend/OpenVoice && python -m openvoice.server${NC}"
    echo ""
fi

# Check environment variables
echo -e "${YELLOW}Checking environment variables...${NC}"
if [ -f "frontend/.env.local" ]; then
    echo -e "${GREEN}✅ .env.local file exists${NC}"
    
    # Check for required variables
    if grep -q "OPENVOICE_URL" frontend/.env.local; then
        echo -e "${GREEN}  ✓ OPENVOICE_URL configured${NC}"
    else
        echo -e "${RED}  ✗ OPENVOICE_URL missing${NC}"
    fi
    
    if grep -q "GOOGLE_GENERATIVE_AI_API_KEY" frontend/.env.local; then
        echo -e "${GREEN}  ✓ GOOGLE_GENERATIVE_AI_API_KEY configured${NC}"
    else
        echo -e "${RED}  ✗ GOOGLE_GENERATIVE_AI_API_KEY missing${NC}"
    fi
    
    if grep -q "NEXT_PUBLIC_SUPABASE_URL" frontend/.env.local; then
        echo -e "${GREEN}  ✓ NEXT_PUBLIC_SUPABASE_URL configured${NC}"
    else
        echo -e "${RED}  ✗ NEXT_PUBLIC_SUPABASE_URL missing${NC}"
    fi
else
    echo -e "${RED}❌ .env.local file not found${NC}"
    echo -e "${YELLOW}Please create frontend/.env.local with required variables${NC}"
fi

echo ""
echo -e "${YELLOW}Starting frontend development server...${NC}"
cd frontend
npm run dev

