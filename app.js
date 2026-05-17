// app.js - Full Stack Application Logic (API Integration)

const ROLES = {
    STUDENT: 'Student',
    CA: 'CA',
    MENTOR: 'Mentor',
    HOD: 'HOD'
};

const STATUS = {
    PENDING_CA: 'Pending CA',
    PENDING_MENTOR: 'Pending Mentor',
    PENDING_HOD: 'Pending HOD',
    APPROVED: 'Approved',
    REJECTED: 'Rejected'
};

const API_URL = 'http://localhost:5000/api';

// Authentication Controller
const Auth = {
    login: async (username, password, role) => {
        if(!username || !password) return alert("Please enter username and password");
        try {
            const response = await fetch(`${API_URL}/auth/login`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ username, password, role })
            });
            const data = await response.json();
            
            if (!response.ok) throw new Error(data.message || 'Login failed');

            localStorage.setItem('currentUser', JSON.stringify(data.user));
            
            if(role === ROLES.STUDENT) window.location.href = 'student.html';
            else window.location.href = 'staff.html';

        } catch (err) {
            alert(err.message);
        }
    },
    register: async (username, name, password, role, studentType, parentMobile) => {
        if(!username || !password || !name) return alert("Please fill all fields");
        try {
            const response = await fetch(`${API_URL}/auth/register`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ username, name, password, role, studentType, parentMobile })
            });
            const data = await response.json();
            
            if (!response.ok) throw new Error(data.message || 'Registration failed');
            
            alert("Registration successful! You can now log in.");
        } catch (err) {
            alert(err.message);
        }
    },
    logout: () => {
        localStorage.removeItem('currentUser');
        window.location.href = 'index.html';
    },
    getCurrentUser: () => {
        const user = localStorage.getItem('currentUser');
        return user ? JSON.parse(user) : null;
    },
    requireAuth: (allowedRoles) => {
        const user = Auth.getCurrentUser();
        if (!user) {
            window.location.href = 'index.html';
            return null;
        }
        if (allowedRoles && !allowedRoles.includes(user.role)) {
            alert("Unauthorized access!");
            Auth.logout();
            return null;
        }
        return user;
    }
};

// Database/API Wrapper
const DB = {
    getRequests: async (queryFilter = {}) => {
        try {
            const params = new URLSearchParams(queryFilter).toString();
            const res = await fetch(`${API_URL}/requests?${params}`);
            if (!res.ok) throw new Error('Failed to fetch requests');
            return await res.json();
        } catch (err) {
            console.error(err);
            return [];
        }
    },
    addRequest: async (req) => {
        try {
            const res = await fetch(`${API_URL}/requests`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(req)
            });
            if (!res.ok) throw new Error('Failed to submit request');
            return await res.json();
        } catch (err) {
            console.error(err);
            alert("Error submitting request. Is the backend running?");
            throw err;
        }
    },
    updateRequestStatus: async (id, newStatus) => {
        try {
            const res = await fetch(`${API_URL}/requests/${id}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ status: newStatus })
            });
            if (!res.ok) throw new Error('Failed to update request');
            return await res.json();
        } catch (err) {
            console.error(err);
            alert("Error updating status. Is the backend running?");
        }
    }
};

// UI Helpers
const UI = {
    getBadgeClass: (status) => {
        if (status === STATUS.APPROVED) return 'badge-approved';
        if (status === STATUS.REJECTED) return 'badge-rejected';
        return 'badge-pending';
    },
    formatDate: (isoString) => {
        const date = new Date(isoString);
        return date.toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' });
    },
    renderSidebarProfile: (user) => {
        const sidebar = document.getElementById('sidebar-profile');
        if (sidebar) {
            const displayName = user.name || user.username;
            const extraInfo = user.studentType ? ` &bull; ${user.studentType}` : '';
            sidebar.innerHTML = `
                <div class="avatar">${displayName.charAt(0).toUpperCase()}</div>
                <h3>${displayName}</h3>
                <p>${user.role}${extraInfo}</p>
            `;
        }
    }
};
