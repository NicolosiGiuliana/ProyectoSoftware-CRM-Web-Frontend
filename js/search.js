import { PROJECT_URLS, CAMPAIGN_URLS, CLIENT_URLS, INTERACTION_URLS, USER_URLS, TASKSTATUS_URLS } from './utilities.js';
import { showSpinner, hideSpinner } from './components/spinners.js';       

const state = {
    filters: {
        name: '',
        client: '',
        campaignType: '',
    },
    pagination: {
        currentPage: 1,
        projectsPerPage: 8, // Tamaño de página predeterminado, se cambia con filtro size
    },
};

window.onload = async function () {
    await loadCampaignTypes();
    await loadClients();
    getProjects();
};

async function loadCampaignTypes() {
    try {
        const response = await fetch(CAMPAIGN_URLS.GET_CAMPAIGN);
        const campaignTypes = await response.json();

        const campaignTypeSelect = document.getElementById("campaignTypeSelect");
        campaignTypes.forEach(campaign => {
            const option = document.createElement("option");
            option.value = campaign.id;
            option.textContent = campaign.name;
            campaignTypeSelect.appendChild(option);
        });
        campaignTypeSelect.addEventListener('change', () => {
            state.filters.campaignType = campaignTypeSelect.value || '';
            state.pagination.currentPage = 1;
            // Ya no llamamos a getProjects()
        });
    } catch (error) {
        console.error("Error loading campaign types:", error);
        await Swal.fire({
            icon: 'error',
            title: 'Error Loading Campaign Types',
            text: `Failed to load campaign types: ${error.message}`,
            allowOutsideClick: false,
        });
    }
}

async function loadClients() {
    try {
        const response = await fetch(CLIENT_URLS.GET_CLIENT);
        const clients = await response.json();

        const clientSelect = document.getElementById("clientSelect");
        clients.forEach(client => {
            const option = document.createElement("option");
            option.value = client.id;
            option.textContent = client.name;
            clientSelect.appendChild(option);
        });

        clientSelect.addEventListener('change', () => {
            state.filters.client = clientSelect.value || '';
            state.pagination.currentPage = 1;
        });
    } catch (error) {
        console.error("Error loading clients:", error);
        await Swal.fire({
            icon: 'error',
            title: 'Error Loading Clients',
            text: `Failed to load clients: ${error.message}`,
            allowOutsideClick: false,
        });
    }
}

const sizeInput = document.getElementById('size');
sizeInput.addEventListener('change', () => {
    const sizeValue = parseInt(sizeInput.value, 10);
    if (sizeValue > 0) {
        state.pagination.projectsPerPage = sizeValue;
        state.pagination.currentPage = 1;
    }
});

document.addEventListener("DOMContentLoaded", function () {
    const cleanFiltersButton = document.getElementById("clean-filters-button");

    if (cleanFiltersButton) {
        cleanFiltersButton.addEventListener("click", clearFilters);
    }
});

function clearFilters() {
    const textFilters = ['projectNameInput'];  
    textFilters.forEach(filterId => 
    { const filter = document.getElementById(filterId);
        if (filter) {
                filter.value = '';  // Limpiar el valor del campo de texto
            }
        });
    const selectFilters = ['campaignTypeSelect', 'clientSelect'];  
    selectFilters.forEach(filterId => 
    { const filter = document.getElementById(filterId);
        if (filter) {
                filter.value = ''; 
            }
        });
    const sizeFilter = document.getElementById('size');  
        if (sizeFilter) {
            sizeFilter.value = '';  
        }
}

document.getElementById('search-button').addEventListener('click', (event) => {
    event.preventDefault();

    state.filters.name = document.getElementById("projectNameInput").value.trim().toLowerCase() || '';
    state.filters.client = document.getElementById("clientSelect").value || '';
    state.filters.campaignType = document.getElementById("campaignTypeSelect").value || '';

    const sizeValue = parseInt(document.getElementById('size').value, 10);
    if (sizeValue > 0) {
        state.pagination.projectsPerPage = sizeValue;
    } else {
        state.pagination.projectsPerPage = 8; 
    }

    state.pagination.currentPage = 1;
    getProjects();
});

async function getProjects() {
    const { currentPage, projectsPerPage } = state.pagination;
    const { name, client, campaignType } = state.filters;
    const offset = (currentPage - 1) * projectsPerPage;
    const size = projectsPerPage + 1; // Proyecto adicional para versi hay más páginas

    const params = new URLSearchParams();
    if (name) params.append('name', name);
    if (campaignType) params.append('campaign', campaignType);
    if (client) params.append('client', client);
    params.append('offset', offset);
    params.append('size', size);

    showSpinner();
    try {
        const response = await fetch(`${PROJECT_URLS.GET_FILTERS}?${params.toString()}`);
        if (!response.ok) {
            throw new Error('Failed to fetch projects');
        }
        const projects = await response.json();
        if (projects.length === 0) {
            if (state.pagination.currentPage > 1) {
                state.pagination.currentPage--;
                getProjects();
                return;
            } else {
                displayProjects([]); 
                updatePaginationControls(false);
                return;
            }
        }
        let hasMorePages = false;
        if (projects.length > state.pagination.projectsPerPage) {
            hasMorePages = true;
            projects.pop(); 
        }
        displayProjects(projects);
        updatePaginationControls(hasMorePages);
    } catch (error) {
        console.error('Error fetching projects:', error);
        Swal.fire({
            icon: 'error',
            title: 'Error',
            text: error.message,
        });
    } finally {
        hideSpinner(); // Ocultar el spinner cuando la solicitud termina, ya sea con éxito o error
    }
}

function updatePaginationControls(hasMorePages) {
    const prevPageBtn = document.getElementById('prevPageBtn');
    const nextPageBtn = document.getElementById('nextPageBtn');
    const currentPageSpan = document.getElementById('currentPage');

    prevPageBtn.disabled = state.pagination.currentPage <= 1;
    nextPageBtn.disabled = !hasMorePages;

    if (state.pagination.currentPage <= 1) {
        prevPageBtn.disabled = true;
    }
    if (!hasMorePages) {
        nextPageBtn.disabled = true;
    }
    if (currentPageSpan) {
        currentPageSpan.textContent = `Page ${state.pagination.currentPage}`;
    }
}

document.getElementById('prevPageBtn').addEventListener('click', () => {
    if (state.pagination.currentPage > 1) {
        state.pagination.currentPage--;
        getProjects();
    }
});

document.getElementById('nextPageBtn').addEventListener('click', () => {
    state.pagination.currentPage++;
    getProjects();
});

function displayProjects(projects) {
    const container = document.getElementById("projectsContainer");
    container.innerHTML = "";

    if (projects.length === 0) {
        container.innerHTML = '<p>No projects found</p>';
        return;
    }

    projects.forEach(project => {
        const projectCard = document.createElement('div');
        projectCard.classList.add('project-card');
        projectCard.setAttribute("data-project-id", project.id);

        projectCard.innerHTML = `
           <h3>${project.name}</h3>
           <p><strong>Start Date:</strong> ${new Date(project.start).toLocaleDateString()}</p>
           <p><strong>End Date:</strong> ${new Date(project.end).toLocaleDateString()}</p> 
           <p><strong>Campaign Type:</strong> ${project.campaignType.name}</p>
           <p class="client-info">
                <strong>Client:</strong>
                    <span class="client-name">${project.client.name}</span>
                <button class="client-button">
                    <img src="../images/icons/vision.png" alt="Client Info" class="client-info-icon">
                </button>
            </p>

            <div class="button-container">
            <button class="tasks-button">
                <img src="../images/icons/vision.png" alt="Tasks" class="task-icon" />
                <span>Tasks</span>
            </button>
            <button class="interactions-button">
                <img src="../images/icons/vision.png" alt="Interactions" class="interactions-icon" />
                <span>Interactions</span>
            </button>  
            <button data-action="newtask" data-project-id="${project.id}" class="createtasks-button">
                <span>+ New Task</span>
            </button>
        
            <button data-action="newlog" data-project-id="${project.id}" class="loginteractions-button">
                <span>+ New Interaction</span>
            </button>
    </div>
        `;
        container.appendChild(projectCard);

        // Eventos para los botones dentro de la tarjeta
        projectCard.querySelector('.client-button').addEventListener('click', () => {
            showClientInfo(project.client);
        });

        projectCard.querySelector('.tasks-button').addEventListener('click', () => {
            console.log('Project ID:', project.id);
            loadProjectDetails(project.id, 'tasks');
        });

        projectCard.querySelector('.interactions-button').addEventListener('click', () => {
            loadProjectDetails(project.id, 'interactions');
        });

        projectCard.querySelector('.createtasks-button').addEventListener('click', (event) => {
            const projectId = event.currentTarget.dataset.projectId;
            openCreateTaskModal(projectId);
        });

        projectCard.querySelector('.loginteractions-button').addEventListener('click', (event) => {
            const projectId = event.currentTarget.dataset.projectId;
            openLogModal(projectId);
        });
    });
}

async function loadProjectDetails(projectId, type) {
    showSpinner();
    try {
        const response = await fetch(PROJECT_URLS.GET_PROJECT_BY_ID(projectId));
        if (!response.ok) {
            throw new Error('Failed to fetch project details');
        }
        const projectDetails = await response.json();
        console.log(projectDetails); 
        console.log(projectDetails.interactions);
        if (type === 'tasks') {
            const taskList = document.getElementById('tasks-list');
            const taskModalContent = projectDetails.tasks?.length
                ? projectDetails.tasks.map(task => 
                    `<div id="task-${task.id}" class="task-item" 
                        data-task-id="${task.id}" 
                        data-task-name="${task.name}" 
                        data-due-date="${task.dueDate}" 
                        data-status-id="${task.status.id}" 
                        data-assigned-user-id="${task.userAssigned.userID}">
                        <div>
                            <strong>Task:</strong> ${task.name}<br>
                            <strong>Due Date:</strong> ${new Date(task.dueDate).toLocaleDateString()}<br>
                            <strong>Status:</strong> ${task.status.name}<br>
                            <strong>Assigned to:</strong> ${task.userAssigned.name}
                        </div>
                        <button class="edittasks-button" data-task-id="${task.id}">
                            <img src="../images/icons/editar-alt.png" alt="Edit" class="edit-icon"/>
                            <span>Edit Task</span>
                        </button>
                    </div>`
                ).join('')
                : '<p class="no-tasks-message">No tasks found for this project.</p>';

            const projectName = projectDetails.data?.name;
            document.getElementById('tasksModal').querySelector('h2').innerText = `Tasks for Project: ${projectName}`;
            document.getElementById('taskDetails').innerHTML = taskModalContent;

            document.querySelectorAll('.edittasks-button').forEach(button => {
                button.addEventListener('click', (event) => {
                    const taskId = event.currentTarget.dataset.taskId;
                    
                    console.log("Task ID:", taskId);  
                    editTask(taskId);  
                });
            });
            openModal('tasksModal');
        } else if (type === 'interactions') {
            const interactions = projectDetails.interactions || [];
            const predefinedTypes = ['Initial Meeting', 'Phone call', 'Email', 'Presentation of Results']; 
            const interactionsByType = {};

            predefinedTypes.forEach(type => {
                interactionsByType[type] = [];
            });

            interactions.forEach(interaction => {
                const typeName = interaction.interactionType.name;
                if (!interactionsByType[typeName]) {
                    interactionsByType[typeName] = [];
                }
                interactionsByType[typeName].push(interaction);
            });
      
            const interactionModalContent = `
              <div class="interaction-container">
                ${Object.keys(interactionsByType)
                  .map(type => `
                    <div class="interaction-column">
                      <h3>${type}</h3>
                      ${
                        interactionsByType[type].length
                          ? interactionsByType[type]
                              .sort((a, b) => new Date(b.date) - new Date(a.date))
                              .map(interaction => `
                                <div class="interaction-item">
                                  <strong>Notes:</strong> ${interaction.notes}<br>
                                  <strong>Date:</strong> ${new Date(interaction.date).toLocaleDateString()}<br>
                                </div>
                              `).join('')
                          : '<p class="no-interactions-message" >No interactions for this type.</p>'
                      }
                    </div>
                  `).join('')}
              </div>
            `;
            const projectName = projectDetails.data?.name;
            document.getElementById('interactionsModal').querySelector('h2').innerText = `Interactions for Project: ${projectName}`;
      
            document.getElementById('interactionDetails').innerHTML = interactionModalContent;
            openModal('interactionsModal');
          }
        } catch (error) {
          Swal.fire({
            icon: 'error',
            title: 'Error',
            text: `Failed to load ${type}: ${error.message}`,
            confirmButtonText: 'Close',
          });
        } finally {
            hideSpinner();
        } 
}

document.addEventListener("DOMContentLoaded", () => {
        const taskFilters = document.getElementById("taskFilters");
        taskFilters.addEventListener("click", (event) => {
          const target = event.target;
          if (target.classList.contains("filter-btn")) {
            document.querySelectorAll(".filter-btn").forEach((btn) => btn.classList.remove("active"));
            target.classList.add("active");
      
            const statusId = target.dataset.statusId;
            filterTasksByStatus(statusId);
          }
        });
});

document.getElementById("closeClientsInfoBtn").addEventListener("click", () => closeModal("clientModal"));
document.getElementById("closeTasksInfoBtn").addEventListener("click", () => closeModal("tasksModal"));
document.getElementById("closeInteractionsInfoBtn").addEventListener("click", () => closeModal("interactionsModal"));
document.getElementById('closeTaskModalButton').addEventListener("click", () => closeModal("createTaskModal"));
document.getElementById('closeLogModalButton').addEventListener("click", () => closeModal("logInteractionModal"));
document.getElementById("closeTasksInfoBtn").addEventListener("click", () => toggleTaskModalView("view"));

document.getElementById("createTaskForm").addEventListener("submit", async function (event) {
    event.preventDefault();
    const projectId = this.getAttribute("data-project-id") || this.querySelector("#projectIdInput").value;
    console.log(projectId);

    const taskName = document.getElementById("taskName2").value;
    const dueDate = document.getElementById("dueDate2").value;
    const assignedTo = document.getElementById("assignedToSelect2").value;
    const status = document.getElementById("statusSelect2").value;

    const errors = [];
    if (!projectId) errors.push('Project must be assigned.');
    if (!taskName) errors.push("Task name is required.");
    if (!dueDate) errors.push("Due date is required.");
    if (!assignedTo) errors.push("User must be assigned.");
    if (!status) errors.push("Task status must be assigned.");

    if (errors.length > 0) {
        Swal.fire({
            title: 'Warning',
            html: `<ul style="text-align:left;">${errors.map(err => `<li>${err}</li>`).join('')}</ul>`, 
            icon: 'warning',
            confirmButtonText: 'Accept',
        });
        return;
    }

    if (dueDate < new Date().toISOString().split('T')[0]) {
        Swal.fire({
            title: 'Warning',
            text: 'Due date cannot be in the past.',
            icon: 'warning',
            confirmButtonText: 'Accept',
        });
        return;
    }

    const taskData = {
        Name: taskName,
        DueDate: dueDate,
        User: parseInt(assignedTo), 
        Status: parseInt(status)
    };

    showSpinner();
    try {
        const response = await fetch(`${PROJECT_URLS.PATCH_TASK(projectId)}`, {
            method: "PATCH",
            headers: {
                "Content-Type": "application/json",
            },
            body: JSON.stringify(taskData),
        });

        if (response.ok) {
            Swal.fire({
                title: 'Success',
                text: 'Task created successfully!',
                icon: 'success',
                confirmButtonText: 'Accept',
            });
            document.getElementById("createTaskForm").reset(); // Limpiar el formulario
            document.getElementById("createTaskModal").style.display = "none"; // Cerrar el modal
            document.getElementById("assignedToSelect2").value = ""; 
            document.getElementById("statusSelect2").value = ""; 
        } else {
            throw new Error('Error creating task: ' + response.statusText);
        }
    } catch (error) {
        Swal.fire({
            title: 'Error',
            text: error.message,
            icon: 'error',
            confirmButtonText: 'Accept',
        });
    } finally {
        hideSpinner();
    }
});

document.getElementById("logInteractionModal").addEventListener("submit", async function (event) {
    event.preventDefault();
    const projectId = this.getAttribute("data-project-id") || this.querySelector("#projectIdInput").value;
    console.log(projectId);

    const notes = document.getElementById("notes").value.trim(); 
    const date = document.getElementById("date").value; 
    const interactionType = document.getElementById("interactionTypeSelect").value; 
    
    const errors = []; 
    if (!projectId) errors.push('Project must be assigned.'); 
    if (!date) {
        errors.push("Invalid due date. It's not a valid date.");
    } else {
        const selectedDate = new Date(date);
        const today = new Date();
        today.setHours(0, 0, 0, 0); 
        if (selectedDate < today) {
            errors.push('Date cannot be in the past.');
        }
    }
    if (!interactionType) errors.push('Interaction type must be assigned.');
    if (!notes)  errors.push("Notes cannot be empty.");

    const interactionData = {
        Notes: notes,
        Date: date,
        interactionType: parseInt(interactionType), 
    };
   
    if (errors.length > 0) {
        Swal.fire({
            icon: 'warning',
            title: 'Warning',
            html: `<ul style="text-align:left;">${errors.map(err => `<li>${err}</li>`).join('')}</ul>`, 
            confirmButtonText: 'Accept',
        });
        return; 
    }
    showSpinner();
    try {
        const response = await fetch(PROJECT_URLS.PATCH_INTERACTION(projectId), {
            method: 'PATCH',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(interactionData)
        });
        if (response.ok) {
            Swal.fire({
                icon: 'success',
                title: 'Success!',
                text: 'Interaction logged successfully.',
                confirmButtonText: 'Accept',
            });
            document.getElementById("logInteractionModal").style.display = "none";
            document.getElementById("logInteractionForm").reset();
             
        } else {
            throw new Error('Error creating task: ' + response.statusText);
        }
    } catch (error) {
        Swal.fire({
            title: 'Error',
            text: error.message,
            icon: 'error',
            confirmButtonText: 'Accept',
        });
    } finally {
        hideSpinner();
    } 
});

document.addEventListener('DOMContentLoaded', () => {
    const createButton = document.getElementById('createProject');
    const cancelButton = document.getElementById('cancelButton');
    const overlay = document.getElementById('overlay');
    const createProjectContainer = document.getElementById('createProjectContainer'); 
    createButton.addEventListener('click', async () => {
      createProjectContainer.classList.remove('hidden');
      overlay.classList.remove('hidden');
  
      try {
          loadCampaignTypesForm(),
          loadClientsForm()
          console.log("Campaign types and clients loaded successfully");
      } catch (error) {
        console.error("Error loading data:", error);
      }
    });
    cancelButton.addEventListener('click', closeCreateProject);
    overlay.addEventListener('click', closeCreateProject);
  
    function closeCreateProject() {
      createProjectContainer.classList.add('hidden');
      overlay.classList.add('hidden');
      document.getElementById("createProjectForm").reset(); 
    }
}); 

let lastCheckedName = ""; 
document.getElementById("name").addEventListener("input", async function () {
    const projectName = this.value.trim();

    if (!projectName || projectName === lastCheckedName) return;

    lastCheckedName = projectName;

    let warningMessage = document.getElementById("nameWarning");
    if (!warningMessage) {
        warningMessage = document.createElement("div");
        warningMessage.id = "nameWarning";  
        document.getElementById("name").parentNode.appendChild(warningMessage);
    }

    const isDuplicate = await checkDuplicateProjectName(projectName);

    if (isDuplicate) {
        warningMessage.textContent = "This project name is already taken. Please choose another."; 
    } else {
        warningMessage.textContent = ""; 
    }
});

document.getElementById("createProjectForm").addEventListener("submit", async function (event) {
    event.preventDefault();

    const projectName = document.getElementById("name").value.trim();
    const campaignTypeId = document.getElementById("campaignTypeSelectForm").value;
    const clientId = document.getElementById("clientSelectForm").value;
    const startDate = new Date(document.getElementById("startDate").value);
    const endDate = new Date(document.getElementById("endDate").value);

    const errors = [];
    if (!projectName) errors.push("Project name is required.");
    if (!campaignTypeId) errors.push("Campaign type must be assigned.");
    if (!clientId) errors.push("Client must be assigned.");
    if (!startDate) errors.push("Start date is required.");
    if (!endDate) errors.push("End date is required.");

    if (isNaN(startDate.getTime())) errors.push("Invalid start date. Please enter a valid date.");
    if (isNaN(endDate.getTime())) errors.push("Invalid end date. Please enter a valid date.");
    if (startDate >= endDate) errors.push("End date must be later than start date.");

    if (errors.length > 0) {
        return Swal.fire({
            title: 'Warning',
            icon: 'warning',
            html: `<ul style="text-align:left;">${errors.map(err => `<li>${err}</li>`).join('')}</ul>`,
            confirmButtonText: 'Accept',
        });
    }

    const newProject = {
        Name: projectName,
        Start: startDate.toISOString(),
        End: endDate.toISOString(),
        Client: parseInt(clientId),
        CampaignType: parseInt(campaignTypeId),
    };
    
    showSpinner();
    try {
        const response = await fetch(PROJECT_URLS.POST, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(newProject),
        });

        if (response.ok) {
            Swal.fire({
                title: 'Success!',
                text: 'Project created successfully!',
                icon: 'success',
                confirmButtonText: 'Accept',
            });
            document.getElementById("createProjectForm").reset(); // Limpiar formulario
            document.getElementById("clientSelectForm").value = ""; 
            document.getElementById("campaignTypeSelectForm").value = ""; 
            getProjects(); // Actualizar lista de proyectos
        } else {
            const errorData = await response.json();
            Swal.fire({
                title: 'Error!',
                text: errorData.message || 'Unable to create the project. Please try again.',
                icon: 'error',
                confirmButtonText: 'Accept',
            });
        }
    } catch (error) {
        console.error("Error creating project:", error);
        Swal.fire({
            title: 'Error!',
            text: 'There was a problem creating the project. Please try again later.',
            icon: 'error',
            confirmButtonText: 'Accept',
        });
    } finally{
        hideSpinner();
    }     
});

function openModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) {
        modal.style.display = 'block'; // Mostrar el modal
    } else {
        console.error('Modal not found: ' + modalId);
    }
}

function closeModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) modal.style.display = "none";
}

function showClientInfo(client) {
    console.log(client);
    const clientModal = document.getElementById("clientModal");
    const clientInfoContent = document.getElementById("clientInfoContent");
    
    clientInfoContent.innerHTML = `
        <p><strong>Name:</strong> ${client.name}</p>
        <p><strong>Email:</strong> ${client.email}</p>
        <p><strong>Company:</strong> ${client.company}</p>
        <p><strong>Phone:</strong> ${client.phone}</p>
        <p><strong>Adress:</strong> ${client.address}</p>
    `;
    openModal("clientModal");
}

async function loadCampaignTypesForm() {
    try {
        const response = await fetch(CAMPAIGN_URLS.GET_CAMPAIGN);
        if (!response.ok) {
            throw new Error('Failed to fetch campaign types');
        }

        const campaignTypes = await response.json();
        const campaignTypeSelect = document.getElementById("campaignTypeSelectForm");

        campaignTypeSelect.innerHTML = '';

        const defaultOption = document.createElement("option");
        defaultOption.value = '';
        defaultOption.textContent = 'Select a Campaign Type';
        defaultOption.disabled = true;
        defaultOption.selected = true; 
        campaignTypeSelect.appendChild(defaultOption);

        campaignTypes.forEach(campaign => {
            const option = document.createElement("option");
            option.value = campaign.id;
            option.textContent = campaign.name;
            campaignTypeSelect.appendChild(option);
        });
    } catch (error) {
        console.error("Error loading campaign types:", error);
        await Swal.fire({
            icon: 'error',
            title: 'Error Loading Campaign Types',
            text: `Failed to load campaign types: ${error.message}`,
            allowOutsideClick: false,
        });
    }
}

async function loadClientsForm() {
    try {
        const response = await fetch(CLIENT_URLS.GET_CLIENT);

        if (!response.ok) {
            throw new Error('Failed to fetch clients');
        }

        const clients = await response.json();
        const clientSelect = document.getElementById("clientSelectForm");

        clientSelect.innerHTML = '';
        const defaultOption = document.createElement("option");
        defaultOption.value = '';
        defaultOption.textContent = 'Select a Client';
        defaultOption.disabled = true; 
        defaultOption.selected = true; 
        clientSelect.appendChild(defaultOption);

        clients.forEach(client => {
            const option = document.createElement("option");
            option.value = client.id;
            option.textContent = client.name;
            clientSelect.appendChild(option);
        });
    } catch (error) {
        console.error("Error loading clients:", error);
        await Swal.fire({
            icon: 'error',
            title: 'Error Loading Clients',
            text: `Failed to load clients: ${error.message}`,
            allowOutsideClick: false,
        });
    }
}

async function checkDuplicateProjectName(projectName) {
    try {
        const response = await fetch(`${PROJECT_URLS.GET_FILTERS}?name=${encodeURIComponent(projectName)}`);
        if (response.ok) {
            const data = await response.json();
            return data.length > 0; 
        }
    } catch (error) {
        console.error("Error checking for duplicate project name:", error);
    }
    return false; 
}

async function openCreateTaskModal(projectId) {
    const modal = document.getElementById('createTaskModal');
    modal.style.display = 'block';

    const form = document.getElementById("createTaskForm");
    form.setAttribute("data-project-id", projectId);

    const projectInput = form.querySelector("#projectIdInput");  
    projectInput.value = projectId;

    await loadUsers('assignedToSelect2');
    await loadTaskStatuses('statusSelect2');
    console.log("Opening create task modal for project ID:", projectId);
}

async function loadUsers(selectId) {
    const userSelect = document.getElementById(selectId);
    if (!userSelect) {
        console.error(`Element with ID ${selectId} not found`);
        return;
    }

    if (userSelect && userSelect.children.length > 1) {     // Verificar si ya hay opciones en el select
        console.log("Users already loaded");
        return; // Si ya están cargados, no hacemos nada más
    }

    try {
        const response = await fetch(USER_URLS.GET_USER);
        if (!response.ok) {
            throw new Error('Failed to fetch users');
        }
        const users = await response.json();

        userSelect.innerHTML = ''; // Limpiar el select antes de llenarlo
        const defaultOption = document.createElement("option");
        defaultOption.value = '';
        defaultOption.textContent = 'Select an User';
        defaultOption.disabled = true;
        defaultOption.selected = true;
        userSelect.appendChild(defaultOption);

        if (Array.isArray(users)) {
            users.forEach(user => {
                const option = document.createElement("option");
                option.value = user.userID;
                option.textContent = user.name;
                userSelect.appendChild(option);
            });
        } else {
            throw new Error('Invalid users data format');
        }
    } catch (error) {
        Swal.fire({
            icon: 'error',
            title: 'Error to load users',
            text: error.message
        });
    }
}

async function loadTaskStatuses(selectId) {
    const statusSelect = document.getElementById(selectId);
    if (!statusSelect) {
        console.error(`Element with ID ${selectId} not found`);
        return;
    }

    if (statusSelect && statusSelect.children.length > 1) {
        console.log("Task statuses already loaded");
        return;
    }

    try {
        const response = await fetch(TASKSTATUS_URLS.GET_STATUS);
        if (!response.ok) {
            throw new Error('Failed to fetch task statuses');
        }
        const statuses = await response.json();

        statusSelect.innerHTML = ''; 
        const defaultOption = document.createElement("option");
        defaultOption.value = '';
        defaultOption.textContent = 'Select a Task Status';
        defaultOption.disabled = true;
        defaultOption.selected = true;
        statusSelect.appendChild(defaultOption);

        statuses.forEach(status => {
            const option = document.createElement("option");
            option.value = status.id;
            option.textContent = status.name;
            statusSelect.appendChild(option);
        });
    } catch (error) {
        Swal.fire({
            icon: 'error',
            title: 'Error loading task statuses',
            text: error.message
        });
    }
}

function filterTasksByStatus(statusId) {
    const tasks = document.querySelectorAll(".task-item");
    let hasTasks = false;

    tasks.forEach((task) => {
        const taskStatusId = task.getAttribute("data-status-id");
        const shouldDisplay = statusId === "all" || taskStatusId === statusId;
        task.style.display = shouldDisplay ? "flex" : "none";

        if (shouldDisplay) {
            hasTasks = true;
        }
    });

    const taskDetailsContainer = document.getElementById("taskDetails");
    const noTasksMessage = document.querySelector(".no-tasks-message");

    if (!hasTasks) {
        if (!noTasksMessage) {
            taskDetailsContainer.innerHTML += `<p class="no-tasks-message">No tasks found for this status.</p>`;
        }
    } else {
        if (noTasksMessage) {
            noTasksMessage.remove();
        }
    }
}

async function editTask(taskId) {
    console.log("Task ID:", taskId);

    const taskElement = document.querySelector(`#task-${taskId}`);
    console.log("Task Element:", taskElement);

    if (!taskElement) {
        console.error('Task element not found');
        return;
    }

    const taskName = taskElement.getAttribute('data-task-name') || '';
    let dueDate = taskElement.getAttribute('data-due-date') || '';
    const statusId = taskElement.getAttribute('data-status-id') || '';
    const assignedUserId = taskElement.getAttribute('data-assigned-user-id') || '';

    const taskModalContent = `
        <div>
            <div class="form-row">
                <div class="form-group">    
                    <label for="taskName">Task Name:</label>
                    <input type="text" id="taskName" value="${taskName}" />
                </div>
                <div class="form-group">
                    <label for="dueDate">Due Date:</label>
                    <input type="date" id="dueDate" value="${dueDate.split('T')[0]}" />
                </div>
            </div>

            <div class="form-row">
                <div class="form-group">
                    <label for="statusSelect">Status:</label>
                    <select id="statusSelect" class="task-form-select" name="status">
                        <option value="">Select a Task Status</option>
                    </select>
                    <p class="instructions">Click the box to select a Status</p>
                </div>
                <div class="form-group">
                    <label for="assignedToSelect">Assigned To:</label>
                    <select id="assignedToSelect">
                        <option value="">Select a User</option>
                    </select>
                    <p class="instructions">Click the box to select a User</p>
                </div>
            </div>
        </div>
    `;
    document.getElementById('taskDetails').innerHTML = taskModalContent;

    await loadUsers('assignedToSelect');
    await loadTaskStatuses('statusSelect');

    const statusSelect = document.getElementById('statusSelect');
    const assignedToSelect = document.getElementById('assignedToSelect');

    statusSelect.value = statusId;
    assignedToSelect.value = assignedUserId;

    document.getElementById('saveTaskChanges').onclick = () => saveTaskChanges(taskId);

    showSpinner();
    toggleTaskModalView("edit");
    hideSpinner();
}

function toggleTaskModalView(view) {
    const taskFilters = document.getElementById("taskFilters");
    const saveButton = document.getElementById("saveTaskChanges");
    const closeButton = document.getElementById("closeTasksInfoBtn");

    showSpinner();
    if (view === "edit") {
        taskFilters.style.display = "none";
        saveButton.classList.remove("hidden");
        closeButton.style.display = "inline-block";

    } else {
        taskFilters.style.display = "flex";
        saveButton.classList.add("hidden");
        closeButton.style.display = "inline-block";
    }
    hideSpinner();
}

async function saveTaskChanges(taskId) {
    const taskName = document.getElementById('taskName').value;
    const dueDate = document.getElementById('dueDate').value;
    const statusId = document.getElementById('statusSelect').value;
    const assignedUserId = document.getElementById('assignedToSelect').value;
    const updatedTask = {
        Name: taskName,
        DueDate: dueDate,
        Status: parseInt(statusId),
        User: parseInt(assignedUserId)
    };
    showSpinner();
    try {
        const response = await fetch(PROJECT_URLS.PUT_TASK(taskId), {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(updatedTask),
        });
        if (response.ok) {
            Swal.fire({
                icon: 'success',
                title: 'Task Updated',
                text: 'The task has been successfully updated.',
            });
            closeModal('tasksModal');
            toggleTaskModalView('filtros');
        } else {
            throw new Error('Failed to update task');
        }
    } catch (error) {
        Swal.fire({
            icon: 'error',
            title: 'Error',
            text: `Failed to update task: ${error.message}`,
            confirmButtonText: 'Close',
        });
    } finally  {
        hideSpinner();
    }
}

async function openLogModal(projectId) {
    const modal = document.getElementById("logInteractionModal"); 
    console.log(modal);
    modal.style.display = 'block';

    const form = document.getElementById("logInteractionForm");
    form.setAttribute("data-project-id", projectId);

    const projectInput = form.querySelector("#projectIdInput");  
    projectInput.value = projectId;

    await loadInteractionTypes();
    console.log("Opening create task modal for project ID:", projectId);
}

async function loadInteractionTypes(){
    try {
        const response = await fetch(INTERACTION_URLS.GET_INTERACTION);

        if (!response.ok) {
            throw new Error('Failed to fetch interaction types');
        }
        const interactionTypes = await response.json();
        console.log(interactionTypes); 
        const interactionTypeSelect = document.getElementById("interactionTypeSelect");
        interactionTypeSelect.innerHTML = '';
    
        const defaultOption = document.createElement("option");
        defaultOption.value = '';
        defaultOption.textContent = 'Select an Interaction Type';
        defaultOption.disabled = true; // Deshabilitar la opción
        defaultOption.selected = true; // Seleccionar por defecto
        interactionTypeSelect.appendChild(defaultOption);

        interactionTypes.forEach(interaction => {
            const option = document.createElement("option");
            option.value = interaction.id; 
            option.textContent = interaction.name; 
            interactionTypeSelect.appendChild(option);
        });
    } catch (error) {
        await Swal.fire({
            icon: 'error',
            title: 'Error',
            text: `Failed to load interaction types: ${error.message}`,
            allowOutsideClick: false
        });
    }
}