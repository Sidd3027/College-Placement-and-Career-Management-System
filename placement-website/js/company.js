// company/applicant-details.js
document.addEventListener('DOMContentLoaded', () => {
  if (!window.location.pathname.endsWith('/applicant-details.html')) return;
  const user = guardRole('company');
  const applicationId = Number(new URLSearchParams(window.location.search).get('id'));
  const application = AppData.getApplications().find(app => app.id === applicationId);
  const job = application && AppData.getJobs().find(item =>
    item.id === application.jobId && item.companyId === user.id
  );
  const student = application && AppData.getStudents().find(item =>
    item.id === application.studentId
  );
  const form = document.querySelector('form');

  if (!application || !job || !student) {
    showToast('Applicant details are unavailable.', 'error');
    if (form) form.hidden = true;
    return;
  }

  document.querySelector('.page-head h1').textContent = student.name;

  const details = {
    'Applied for': job.title,
    Branch: student.branch,
    CGPA: student.cgpa,
    'Active backlogs': student.backlogs,
    Skills: student.skills,
    Email: student.email,
    Resume: student.resume,
  };
  document.querySelectorAll('.info dt').forEach(label => {
    const value = details[label.textContent.trim()];
    if (value === undefined) return;
    const content = label.nextElementSibling;
    if (label.textContent === 'Resume') {
      content.querySelector('a').textContent = value;
    } else {
      content.textContent = value;
    }
  });

  const status = document.getElementById('status');
  status.value = application.status;
  document.getElementById('remark').value = application.remarks || '';
  const currentStatus = Array.from(document.querySelectorAll('.info dt'))
    .find(label => label.textContent.trim() === 'Current status')
    .nextElementSibling.querySelector('.badge');
  const statusColor = {
    Applied: 'blue',
    'Under Review': 'yellow',
    Shortlisted: 'green',
    Rejected: 'red',
    Placed: 'green',
  };
  const updateStatusBadge = value => {
    currentStatus.className = `badge ${statusColor[value] || 'blue'}`;
    currentStatus.textContent = value;
  };
  updateStatusBadge(application.status);

  form.addEventListener('submit', event => {
    event.preventDefault();
    AppData.updateApplication({
      ...application,
      status: status.value,
      remarks: document.getElementById('remark').value.trim(),
    });
    updateStatusBadge(status.value);
    showToast('Application status saved.');
  });
});

// company/applicants.js
// ============================================================
// company/applicants.js
// ============================================================

document.addEventListener('DOMContentLoaded', () => {
  if (!window.location.pathname.endsWith('/applicants.html')) return;
  const user = guardRole('company');

  const jobs = AppData.getJobs().filter(j => j.companyId === user.id);
  const jobIds = jobs.map(j => j.id);
  const students = AppData.getStudents();
  const colorMap = {
    Applied: 'blue',
    Shortlisted: 'green',
    'Under Review': 'yellow',
    Placed: 'green',
    Rejected: 'red',
  };

  function getApps() {
    const jobFilter = document.getElementById('jobFilter')?.value || '';
    const statusFilter = document.getElementById('statusFilter')?.value || '';
    const query = (document.getElementById('q')?.value || '').trim().toLowerCase();
    return AppData.getApplications()
      .filter(a => jobIds.includes(a.jobId))
      .filter(a => !jobFilter || a.jobId === Number(jobFilter))
      .filter(a => !statusFilter || a.status === statusFilter)
      .filter(a => {
        const student = students.find(item => item.id === a.studentId);
        const job = jobs.find(item => item.id === a.jobId);
        return (
          !query ||
          (student && student.name.toLowerCase().includes(query)) ||
          (job && job.title.toLowerCase().includes(query))
        );
      });
  }

  function render() {
    const tbody = document.querySelector('tbody');
    if (!tbody) return;
    const apps = getApps();

    if (apps.length === 0) {
      tbody.innerHTML = '<tr><td colspan="6" style="text-align:center;color:#888;">No applicants match these filters.</td></tr>';
      return;
    }

    tbody.innerHTML = apps.map(app => {
      const stu = students.find(s => s.id === app.studentId);
      const job = jobs.find(j => j.id === app.jobId);
      if (!stu || !job) return '';
      return `
        <tr>
          <td>${stu.name}</td>
          <td>${stu.branch}</td>
          <td>${stu.cgpa}</td>
          <td>${job.title}</td>
          <td><span class="badge ${colorMap[app.status] || 'blue'}">${app.status}</span></td>
          <td>
            <select class="status-select" data-id="${app.id}" style="padding:4px 8px;border-radius:4px;border:1px solid #b9c2cb;font-size:13px;">
              ${['Applied','Under Review','Shortlisted','Rejected','Placed'].map(s =>
                `<option ${s === app.status ? 'selected' : ''}>${s}</option>`
              ).join('')}
            </select>
            <button class="btn small save-status" data-id="${app.id}" style="margin-left:6px">Save</button>
            <a class="btn small light" href="applicant-details.html?id=${app.id}">View</a>
          </td>
        </tr>`;
    }).join('');

    // Save status listeners
    document.querySelectorAll('.save-status').forEach(btn => {
      btn.addEventListener('click', () => {
        const appId = parseInt(btn.dataset.id);
        const select = document.querySelector(`.status-select[data-id="${appId}"]`);
        const newStatus = select.value;
        const app = AppData.getApplications().find(a => a.id === appId);
        if (app) {
          AppData.updateApplication({ ...app, status: newStatus });
          showToast('Status updated to ' + newStatus);
          render();
        }
      });
    });
  }

  // Populate job filter dropdown
  const jobFilter = document.getElementById('jobFilter');
  if (jobFilter) {
    jobs.forEach(j => {
      const opt = document.createElement('option');
      opt.value = j.id;
      opt.textContent = j.title;
      jobFilter.appendChild(opt);
    });
    jobFilter.addEventListener('change', render);
  }

  document.getElementById('statusFilter')?.addEventListener('change', render);
  document.getElementById('q')?.addEventListener('input', render);
  document.querySelector('form.filter-bar')?.addEventListener('submit', event => {
    event.preventDefault();
    render();
  });
  render();
});

// company/dashboard.js
// ============================================================
// company/dashboard.js
// ============================================================

document.addEventListener('DOMContentLoaded', () => {
  if (!window.location.pathname.endsWith('/dashboard.html')) return;
  const user = guardRole('company');

  // ── Company name in heading ───────────────────────────────
  const heading = document.querySelector('.page-head h1');
  if (heading) heading.textContent = user.name;

  // ── Load data ─────────────────────────────────────────────
  const myJobs = AppData.getJobs().filter(j => j.companyId === user.id);
  const jobIds = myJobs.map(j => j.id);
  const allApps = AppData.getApplications().filter(a => jobIds.includes(a.jobId));
  const shortlisted = allApps.filter(a => a.status === 'Shortlisted');
  const interviews = AppData.getInterviews().filter(i => i.companyId === user.id && i.status === 'Upcoming');

  // ── Stats ─────────────────────────────────────────────────
  const statNums = document.querySelectorAll('.grid.c4 .stat .num');
  if (statNums[0]) statNums[0].textContent = myJobs.filter(j => j.status === 'approved').length;
  if (statNums[1]) statNums[1].textContent = allApps.length;
  if (statNums[2]) statNums[2].textContent = shortlisted.length;
  if (statNums[3]) statNums[3].textContent = interviews.length;

  // ── Recent applicants table ───────────────────────────────
  const tbody = document.querySelector('tbody');
  if (tbody) {
    const students = AppData.getStudents();
    const jobs = AppData.getJobs();
    const colorMap = {
      Applied: 'blue',
      Shortlisted: 'green',
      'Under Review': 'yellow',
      Placed: 'green',
      Rejected: 'red',
    };

    const rows = allApps.slice(-5).reverse().map(app => {
      const stu = students.find(s => s.id === app.studentId);
      const job = jobs.find(j => j.id === app.jobId);
      if (!stu || !job) return '';
      return `
        <tr>
          <td>${stu.name}</td>
          <td>${job.title}</td>
          <td><span class="badge ${colorMap[app.status] || 'blue'}">${app.status}</span></td>
        </tr>`;
    }).join('');

    tbody.innerHTML = rows || '<tr><td colspan="3" style="text-align:center;color:#888;">No applicants yet.</td></tr>';
  }

  // ── Upcoming interviews list ──────────────────────────────
  const ivList = document.querySelector('.card:last-child ul.clean');
  if (ivList) {
    if (interviews.length === 0) {
      ivList.innerHTML = '<li>No upcoming interviews.</li>';
    } else {
      ivList.innerHTML = interviews.map(iv =>
        `<li>${iv.date}, ${iv.time}: ${iv.type} round</li>`
      ).join('');
    }
  }
});

// company/interviews.js
document.addEventListener('DOMContentLoaded', () => {
  if (!window.location.pathname.endsWith('/interviews.html')) return;
  const user = guardRole('company');
  const jobs = AppData.getJobs().filter(job => job.companyId === user.id);
  const applications = AppData.getApplications();
  const jobSelect = document.getElementById('job');
  const studentSelect = document.getElementById('interviewStudent');
  const form = document.getElementById('scheduleForm');
  const tbody = document.querySelector('tbody');

  function render() {
    if (!tbody) return;
    const interviews = AppData.getInterviews().filter(interview =>
      interview.companyId === user.id
    );
    if (interviews.length === 0) {
      tbody.innerHTML = '<tr><td colspan="6" style="text-align:center;color:#888;">No interviews scheduled.</td></tr>';
      return;
    }

    const students = AppData.getStudents();
    tbody.innerHTML = interviews.map(interview => {
      const student = students.find(item => item.id === interview.studentId);
      return `
        <tr>
          <td>${interview.role}</td>
          <td>${interview.type}</td>
          <td>${interview.date}</td>
          <td>${interview.time}</td>
          <td>${student ? student.name : 'Unknown'}</td>
          <td><span class="badge blue">${interview.status}</span></td>
        </tr>`;
    }).join('');
  }

  function populateApplicants() {
    if (!studentSelect || !jobSelect) return;
    const jobId = Number(jobSelect.value);
    const applicantIds = applications
      .filter(application => application.jobId === jobId)
      .map(application => application.studentId);
    const students = AppData.getStudents().filter(student =>
      applicantIds.includes(student.id)
    );

    studentSelect.replaceChildren();
    const placeholder = document.createElement('option');
    placeholder.value = '';
    placeholder.textContent = students.length ? 'Select an applicant' : 'No applicants for this job';
    studentSelect.appendChild(placeholder);
    students.forEach(student => {
      const option = document.createElement('option');
      option.value = student.id;
      option.textContent = student.name;
      studentSelect.appendChild(option);
    });
    studentSelect.disabled = students.length === 0;
  }

  if (jobSelect) {
    jobs.forEach(job => {
      const option = document.createElement('option');
      option.value = job.id;
      option.textContent = job.title;
      jobSelect.appendChild(option);
    });
    jobSelect.addEventListener('change', populateApplicants);
  }
  populateApplicants();

  if (form) {
    form.addEventListener('submit', event => {
      event.preventDefault();
      if (!form.reportValidity()) return;

      const job = jobs.find(item => item.id === Number(jobSelect.value));
      const student = AppData.getStudents().find(item =>
        item.id === Number(studentSelect.value)
      );
      if (!job || !student) {
        showToast('Select a job and one of its applicants.', 'error');
        return;
      }

      const mode = document.getElementById('mode').value;
      const venue = document.getElementById('venue').value.trim();
      AppData.addInterview({
        studentId: student.id,
        companyId: user.id,
        jobId: job.id,
        company: user.name,
        role: job.title,
        type: document.getElementById('round').value,
        date: document.getElementById('date').value,
        time: document.getElementById('time').value,
        venue: mode === 'Online' ? `Online: ${venue}` : venue,
        status: 'Upcoming',
      });

      showToast('Interview scheduled.');
      form.reset();
      populateApplicants();
      render();
    });
  }

  render();
});

document.addEventListener('DOMContentLoaded', () => {
  if (!window.location.pathname.endsWith('/manage-jobs.html')) return;
  const user = guardRole('company');

  function render() {
    const jobs = AppData.getJobs().filter(j => j.companyId === user.id);
    const tbody = document.querySelector('tbody');
    if (!tbody) return;

    if (jobs.length === 0) {
      tbody.innerHTML = '<tr><td colspan="5" style="text-align:center;color:#888;">No jobs posted yet. <a href="post-job.html">Post a job</a></td></tr>';
      return;
    }

    const statusColor = { approved: 'green', pending: 'yellow', rejected: 'red' };

    tbody.innerHTML = jobs.map(job => `
      <tr>
        <td>${job.title}</td>
        <td>${job.package} LPA</td>
        <td>${job.lastDate}</td>
        <td><span class="badge ${statusColor[job.status] || 'blue'}">${job.status}</span></td>
        <td>
          <button class="btn small light delete-job" data-id="${job.id}">Delete</button>
        </td>
      </tr>`).join('');

    // Delete listeners
    document.querySelectorAll('.delete-job').forEach(btn => {
      btn.addEventListener('click', () => {
        const jobId = parseInt(btn.dataset.id);
        const job = AppData.getJobs().find(j => j.id === jobId);
        showModal({
          title: 'Delete Job Opening',
          bodyHtml: `<p>Are you sure you want to delete <strong>${job ? job.title : 'this job'}</strong>? This cannot be undone.</p>`,
          confirmText: 'Delete Job',
          confirmClass: 'btn danger',
          showCancel: true,
          onConfirm: () => {
            AppData.deleteJob(jobId);
            closeModal();
            showToast('Job deleted.', 'warning');
            render();
          },
        });
      });
    });
  }

  render();
});


document.addEventListener('DOMContentLoaded', () => {
  if (!window.location.pathname.endsWith('/post-job.html')) return;
  const user = guardRole('company');

  const form = document.querySelector('form');
  if (!form) return;

  form.addEventListener('submit', (e) => {
    e.preventDefault();

    // Collect checked branches
    const branches = [
      ...document.querySelectorAll('input[name="branch"]:checked'),
    ].map(c => c.value);
    if (branches.length === 0) {
      showToast('Please select at least one eligible branch.', 'error');
      return;
    }

    const cgpa = parseFloat(document.getElementById('cgpa').value);
    if (isNaN(cgpa) || cgpa < 0 || cgpa > 10) {
      showToast('Please enter a valid minimum CGPA (0-10).', 'error');
      return;
    }

    const pkg = parseFloat(document.getElementById('pkg').value);
    if (isNaN(pkg) || pkg <= 0) {
      showToast('Please enter a valid package.', 'error');
      return;
    }

    const company = AppData.getCompanies().find(c => c.id === user.id) || {
      name: user.name,
    };

    const newJob = {
      title: document.getElementById('title').value.trim(),
      company: company.name,
      companyId: user.id,
      location: document.getElementById('loc').value.trim(),
      type: document.getElementById('type').value,
      package: pkg,
      minCGPA: cgpa,
      branches,
      skills: document.getElementById('skills').value.trim(),
      description: document.getElementById('desc').value.trim(),
      lastDate: document.getElementById('last').value,
      status: 'pending', // admin must approve
    };

    AppData.addJob(newJob);
    showToast('Job posted! Waiting for admin approval.', 'info');
    form.reset();
  });
});

// company/profile.js
document.addEventListener('DOMContentLoaded', () => {
  if (!window.location.pathname.endsWith('/profile.html')) return;
  const user = guardRole('company');
  const company = AppData.getCompanies().find(item => item.id === user.id);
  const form = document.querySelector('form');
  if (!company || !form) return;

  const fields = {
    cname: 'name',
    industry: 'sector',
    hr: 'contactName',
    hremail: 'email',
    phone: 'phone',
    web: 'website',
    location: 'location',
    about: 'about',
  };

  Object.entries(fields).forEach(([id, property]) => {
    const field = document.getElementById(id);
    if (!field) return;
    const value = company[property] || '';
    if (field instanceof HTMLSelectElement && value &&
        !Array.from(field.options).some(option => option.value === value)) {
      const option = document.createElement('option');
      option.value = value;
      option.textContent = value;
      field.appendChild(option);
    }
    field.value = value;
  });

  form.addEventListener('submit', event => {
    event.preventDefault();
    const updated = { ...company };
    Object.entries(fields).forEach(([id, property]) => {
      const field = document.getElementById(id);
      if (field) updated[property] = field.value.trim();
    });

    const duplicate = AppData.getAccounts().some(account =>
      account.role === 'company' && account.id !== user.id &&
      (account.email.toLocaleLowerCase() === updated.email.toLocaleLowerCase() ||
        account.name.toLocaleLowerCase() === updated.name.toLocaleLowerCase())
    );
    if (duplicate) {
      showToast('That company name or email is already in use.', 'error');
      return;
    }

    AppData.updateCompany(updated);
    const account = AppData.getAccounts().find(item =>
      item.role === 'company' && item.id === user.id
    );
    if (account) {
      AppData.updateAccount({ ...account, name: updated.name, email: updated.email });
    }
    AppData.setCurrentUser({ ...user, name: updated.name, email: updated.email });
    const signedIn = document.querySelector('.sidebar .signed-in');
    if (signedIn) signedIn.textContent = `Signed in as ${updated.name}`;
    showToast('Company profile saved.');
  });
});
