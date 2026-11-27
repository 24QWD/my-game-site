// ==============================================
// БАЗОВЫЕ КНОПКИ "ПОДРОБНЕЕ" (из старых ЛР)
// ==============================================
document.addEventListener('DOMContentLoaded', function() {
    const allButtons = document.querySelectorAll('.details-btn');
    for (let i = 0; i < allButtons.length; i++) {
        const button = allButtons[i];
        button.addEventListener('click', function() {
            const detailsBlock = button.nextElementSibling;
            if (detailsBlock.style.display === 'none') {
                detailsBlock.style.display = 'block';
                button.textContent = 'Скрыть';
            } else {
                detailsBlock.style.display = 'none';
                button.textContent = 'Подробнее';
            }
        });
        button.addEventListener('mouseover', function() { button.style.backgroundColor = 'orange'; });
        button.addEventListener('mouseout', function() { button.style.backgroundColor = '#3498db'; });
    }
});

// ==============================================
// ЛАБОРАТОРНАЯ №5: Загрузка и отрисовка игр
// ==============================================
document.addEventListener('DOMContentLoaded', function () {
    waitForFirebase();
});

function waitForFirebase() {
    if (window.firebaseReady && window.db) {
        // Инициализируем загрузку игр (используем функцию из ЛР №11 с фильтрами)
        if (typeof loadAllGames === 'function') {
            loadAllGames(); 
        }
        // Инициализируем лидерборд
        if (typeof loadLeaderboard === 'function') {
            loadLeaderboard();
        }
    } else {
        setTimeout(waitForFirebase, 100);
    }
}

function renderGames(games) {
    const container = document.getElementById('games-container');
    if (!container) return;

    container.innerHTML = '';

    if (games.length === 0) {
        container.innerHTML = '<p>Пока нет игр в базе данных</p>';
        return;
    }

    games.forEach(function (game) {
        const card = document.createElement('div');
        card.className = 'game-card';
        card.setAttribute('data-id', game.id);

        card.innerHTML = `
            <img src="${game.imageUrl || 'https://via.placeholder.com/280x150'}" 
                 alt="${game.title}" 
                 class="game-image">
            <h3 class="game-title">${game.title}</h3>
            <p class="game-short">Жанр: ${game.genre}</p>
            <p class="game-rating">★ Рейтинг: ${game.rating}/10</p>
            
            <div class="card-actions">
                <button class="edit-btn" data-id="${game.id}">✎ Изменить</button>
                <button class="delete-btn" data-id="${game.id}">🗑 Удалить</button>
            </div>
        `;
        container.appendChild(card);
    });

    attachCardHandlers();
}

function showError() {
    const container = document.getElementById('games-container');
    if(container) {
        container.innerHTML = `<p style="color: red;">Ошибка загрузки игр. Проверь консоль (F12).</p>`;
    }
}

// ==============================================
// ДОБАВЛЕНИЕ НОВОЙ ИГРЫ
// ==============================================
document.addEventListener('DOMContentLoaded', function() {
    const form = document.getElementById('add-game-form');

    if (form) {
        form.addEventListener('submit', async function(event) {
            event.preventDefault();

            const title = document.getElementById('title').value.trim();
            const genre = document.getElementById('genre').value.trim();
            const rating = parseFloat(document.getElementById('rating').value);
            const imageUrl = document.getElementById('imageUrl').value.trim();
            const releaseDate = document.getElementById('releaseDate').value;

            if (!title || !genre || isNaN(rating)) {
                alert('Заполните все обязательные поля!');
                return;
            }

            try {
                const { collection, addDoc } = await import('https://www.gstatic.com/firebasejs/11.6.0/firebase-firestore.js');

                await addDoc(collection(window.db, 'games'), {
                    title,
                    genre,
                    rating,
                    imageUrl: imageUrl || 'https://via.placeholder.com/280x150',
                    releaseDate
                });

                alert('Игра успешно добавлена!');
                form.reset();

                // Обновляем список с учетом фильтров
                if (typeof loadAllGames === 'function') loadAllGames();

            } catch (error) {
                console.error('Ошибка:', error);
                alert('Ошибка при добавлении: ' + error.message);
            }
        });
    }
});

// =====================================================
// ЛАБОРАТОРНАЯ №7: Удаление и редактирование
// =====================================================
async function deleteGame(id) {
    const confirmed = confirm('Вы уверены, что хотите удалить эту игру?');
    if (!confirmed) return;

    try {
        const { doc, deleteDoc } = await import('https://www.gstatic.com/firebasejs/11.6.0/firebase-firestore.js');
        await deleteDoc(doc(window.db, 'games', id));
        
        alert('Игра успешно удалена!');
        
        // Для красоты анимируем удаление карточки
        const cardToRemove = document.querySelector(`.game-card[data-id="${id}"]`);
        if (cardToRemove) {
            cardToRemove.classList.add('removing');
            setTimeout(() => cardToRemove.remove(), 300);
        }
        
        // Обновляем данные и фильтры (с небольшой задержкой, чтобы анимация прошла)
        setTimeout(() => {
            if (typeof loadAllGames === 'function') loadAllGames();
        }, 300);
        
    } catch (error) {
        console.error('Ошибка удаления:', error);
        alert('Ошибка при удалении: ' + error.message);
    }
}

async function openEditModal(id) {
    try {
        const { doc, getDoc } = await import('https://www.gstatic.com/firebasejs/11.6.0/firebase-firestore.js');
        const docSnap = await getDoc(doc(window.db, 'games', id));

        if (!docSnap.exists()) {
            alert('Игра не найдена');
            return;
        }

        const game = docSnap.data();
        
        document.getElementById('edit-id').value = id;
        document.getElementById('edit-title').value = game.title || '';
        document.getElementById('edit-genre').value = game.genre || '';
        document.getElementById('edit-rating').value = game.rating || 0;
        document.getElementById('edit-imageUrl').value = game.imageUrl || '';

        document.getElementById('edit-modal').classList.add('active');
        
    } catch (error) {
        console.error('Ошибка:', error);
        alert('Ошибка загрузки данных: ' + error.message);
    }
}

function attachCardHandlers() {
    // Удаление
    document.querySelectorAll('.delete-btn').forEach(function(button) {
        button.addEventListener('click', function(event) {
            event.stopPropagation();
            deleteGame(button.getAttribute('data-id'));
        });
    });

    // Изменение
    document.querySelectorAll('.edit-btn').forEach(function(button) {
        button.addEventListener('click', function(event) {
            event.stopPropagation();
            openEditModal(button.getAttribute('data-id'));
        });
    });
}

// Обработка формы редактирования
document.addEventListener('DOMContentLoaded', function() {
    const editForm = document.getElementById('edit-form');
    const modal = document.getElementById('edit-modal');
    const cancelBtn = document.getElementById('cancel-edit');

    if (editForm) {
        editForm.addEventListener('submit', async function(event) {
            event.preventDefault();

            const id = document.getElementById('edit-id').value;
            const title = document.getElementById('edit-title').value.trim();
            const genre = document.getElementById('edit-genre').value.trim();
            const rating = parseFloat(document.getElementById('edit-rating').value);
            const imageUrl = document.getElementById('edit-imageUrl').value.trim();

            if (!title || !genre || isNaN(rating)) {
                alert('Заполните все обязательные поля!');
                return;
            }

            try {
                const { doc, updateDoc } = await import('https://www.gstatic.com/firebasejs/11.6.0/firebase-firestore.js');
                
                await updateDoc(doc(window.db, 'games', id), {
                    title, genre, rating, imageUrl
                });

                alert('Игра успешно обновлена!');
                modal.classList.remove('active');
                editForm.reset();
                
                if (typeof loadAllGames === 'function') loadAllGames();
                
            } catch (error) {
                console.error('Ошибка обновления:', error);
                alert('Ошибка при обновлении: ' + error.message);
            }
        });
    }

    if (cancelBtn) {
        cancelBtn.addEventListener('click', function() {
            modal.classList.remove('active');
            editForm.reset();
        });
    }

    if (modal) {
        modal.addEventListener('click', function(event) {
            if (event.target === modal) {
                modal.classList.remove('active');
                editForm.reset();
            }
        });
    }

    document.addEventListener('keydown', function(event) {
        if (event.key === 'Escape' && modal && modal.classList.contains('active')) {
            modal.classList.remove('active');
            editForm.reset();
        }
    });
});

// ===================================================
// ЛАБОРАТОРНАЯ №8: Аутентификация
// ===================================================
document.addEventListener('DOMContentLoaded', function() {
    const loginBtn = document.getElementById('login-btn');
    const authModal = document.getElementById('auth-modal');
    const modalClose = document.getElementById('modal-close');
    
    if (loginBtn) loginBtn.addEventListener('click', () => authModal.classList.add('active'));
    if (modalClose) modalClose.addEventListener('click', () => authModal.classList.remove('active'));
    if (authModal) {
        authModal.addEventListener('click', function(event) {
            if (event.target === authModal) authModal.classList.remove('active');
        });
    }

    document.addEventListener('keydown', function(event) {
        if (event.key === 'Escape' && authModal && authModal.classList.contains('active')) {
            authModal.classList.remove('active');
        }
    });

    // Переключение вкладок
    const tabs = document.querySelectorAll('.auth-tab');
    tabs.forEach(function(tab) {
        tab.addEventListener('click', function() {
            tabs.forEach(t => t.classList.remove('active'));
            tab.classList.add('active');
            const tabName = tab.getAttribute('data-tab');
            document.querySelectorAll('.auth-form').forEach(f => f.classList.remove('active'));
            document.getElementById(tabName + '-form').classList.add('active');
        });
    });

    // Регистрация
    const registerForm = document.getElementById('register-form');
    if (registerForm) {
        registerForm.addEventListener('submit', async function(event) {
            event.preventDefault();
            const name = document.getElementById('register-name').value.trim();
            const email = document.getElementById('register-email').value.trim();
            const password = document.getElementById('register-password').value;

            try {
                const { createUserWithEmailAndPassword, updateProfile } = await import('https://www.gstatic.com/firebasejs/11.6.0/firebase-auth.js');
                const userCredential = await createUserWithEmailAndPassword(window.auth, email, password);
                await updateProfile(userCredential.user, { displayName: name });
                alert('Вы успешно зарегистрированы!');
                registerForm.reset();
                authModal.classList.remove('active');
            } catch (error) {
                handleAuthError(error);
            }
        });
    }

    // Вход
    const loginForm = document.getElementById('login-form');
    if (loginForm) {
        loginForm.addEventListener('submit', async function(event) {
            event.preventDefault();
            const email = document.getElementById('login-email').value.trim();
            const password = document.getElementById('login-password').value;

            try {
                const { signInWithEmailAndPassword } = await import('https://www.gstatic.com/firebasejs/11.6.0/firebase-auth.js');
                await signInWithEmailAndPassword(window.auth, email, password);
                alert('Вы успешно вошли!');
                loginForm.reset();
                authModal.classList.remove('active');
            } catch (error) {
                handleAuthError(error);
            }
        });
    }

    // Выход
    const logoutBtn = document.getElementById('logout-btn');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', async function() {
            try {
                const { signOut } = await import('https://www.gstatic.com/firebasejs/11.6.0/firebase-auth.js');
                await signOut(window.auth);
            } catch (error) {
                console.error('Ошибка выхода:', error);
            }
        });
    }

    waitForAuthForModal();
});

function waitForAuthForModal() {
    if (window.firebaseReady && window.auth) {
        trackAuthStateForModal();
    } else {
        setTimeout(waitForAuthForModal, 100);
    }
}

async function trackAuthStateForModal() {
    const { onAuthStateChanged } = await import('https://www.gstatic.com/firebasejs/11.6.0/firebase-auth.js');
    
    onAuthStateChanged(window.auth, function(user) {
        const loginBtn = document.getElementById('login-btn');
        const userMenu = document.getElementById('user-menu');
        const addGameWrapper = document.getElementById('add-game-wrapper') || document.querySelector('.add-game-section');

        if (user) {
            if (loginBtn) loginBtn.style.display = 'none';
            if (userMenu) userMenu.style.display = 'flex';
            const nameEl = document.getElementById('user-display-name');
            if (nameEl) nameEl.textContent = user.displayName || user.email.split('@')[0];
            if (addGameWrapper) addGameWrapper.style.display = 'block';
        } else {
            if (loginBtn) loginBtn.style.display = 'block';
            if (userMenu) userMenu.style.display = 'none';
            if (addGameWrapper) addGameWrapper.style.display = 'none';
        }
    });
}

function handleAuthError(error) {
    switch (error.code) {
        case 'auth/email-already-in-use': alert('Этот email уже используется'); break;
        case 'auth/invalid-email': alert('Неверный формат email'); break;
        case 'auth/weak-password': alert('Пароль слишком простой (мин. 6 символов)'); break;
        case 'auth/user-not-found': alert('Пользователь не найден'); break;
        case 'auth/wrong-password': alert('Неверный пароль'); break;
        case 'auth/invalid-credential': alert('Неверный email или пароль'); break;
        default: alert('Ошибка: ' + error.message);
    }
}

// =============================================
// ЛАБОРАТОРНАЯ №9: Лидерборд
// =============================================
async function loadLeaderboard(gameFilter = "") {
    const tbody = document.getElementById('leaderboard-body');
    if (!tbody) return;

    tbody.innerHTML = '<tr><td colspan="4" style="text-align: center;">Загрузка...</td></tr>';

    try {
        const { collection, query, orderBy, limit, where, getDocs } = await import('https://www.gstatic.com/firebasejs/11.6.0/firebase-firestore.js');
        
        let q = gameFilter 
            ? query(collection(window.db, 'scores'), where('gameTitle', '==', gameFilter), orderBy('score', 'desc'), limit(10))
            : query(collection(window.db, 'scores'), orderBy('score', 'desc'), limit(10));

        const querySnapshot = await getDocs(q);
        const scores = [];
        querySnapshot.forEach((doc) => scores.push(doc.data()));
        renderLeaderboard(scores);

    } catch (error) {
        console.error('Ошибка лидерборда:', error);
        tbody.innerHTML = `<tr><td colspan="4" style="text-align: center; color: #e74c3c;">Ошибка загрузки. Проверь консоль.</td></tr>`;
    }
}

function renderLeaderboard(scores) {
    const tbody = document.getElementById('leaderboard-body');
    if (!tbody) return;
    
    if (scores.length === 0) {
        tbody.innerHTML = '<tr><td colspan="4" style="text-align: center;">Пока нет рекордов</td></tr>';
        return;
    }

    const medals = ['🥇', '🥈', '🥉'];
    tbody.innerHTML = '';

    scores.forEach(function(score, index) {
        const tr = document.createElement('tr');
        const place = index < 3 ? medals[index] : (index + 1);
        tr.innerHTML = `
            <td><strong>${place}</strong></td>
            <td>${score.playerName}</td>
            <td><strong>${score.score.toLocaleString()}</strong></td>
            <td>${score.gameTitle}</td>
        `;
        tbody.appendChild(tr);
    });
}

document.addEventListener('DOMContentLoaded', function() {
    const scoreForm = document.getElementById('score-form');
    const gameFilter = document.getElementById('leaderboard-game-filter');

    if (scoreForm) {
        scoreForm.addEventListener('submit', async function(event) {
            event.preventDefault();
            const playerName = document.getElementById('player-name').value.trim();
            const score = parseInt(document.getElementById('player-score').value);
            const gameTitle = document.getElementById('game-title').value;

            if (!playerName || isNaN(score) || !gameTitle) {
                alert('Заполните все поля!');
                return;
            }

            try {
                const { collection, addDoc } = await import('https://www.gstatic.com/firebasejs/11.6.0/firebase-firestore.js');
                await addDoc(collection(window.db, 'scores'), {
                    playerName, score, gameTitle, createdAt: new Date()
                });
                alert('Рекорд успешно добавлен!');
                scoreForm.reset();
                loadLeaderboard(gameFilter.value);
            } catch (error) {
                alert('Ошибка: ' + error.message);
            }
        });
    }

    if (gameFilter) {
        gameFilter.addEventListener('change', function() { loadLeaderboard(this.value); });
    }
});

// ============================================
// ЛАБОРАТОРНАЯ №11: Поиск и фильтрация
// ============================================
let allGames = [];

async function loadAllGames() {
    showSkeletons(3); // Показываем заглушки, пока грузим

    try {
        const { collection, getDocs } = await import('https://www.gstatic.com/firebasejs/11.6.0/firebase-firestore.js');

        const querySnapshot = await getDocs(collection(window.db, 'games'));
        
        allGames = []; 
        querySnapshot.forEach(function(doc) {
            allGames.push({ id: doc.id, ...doc.data() });
        });

        console.log('✅ Загружено игр для фильтрации:', allGames.length);
        applyFilters(); // Отрисовываем с учетом фильтров
        
    } catch (error) {
        console.error('❌ Ошибка загрузки:', error);
        showError();
    }
}

function applyFilters() {
    const searchText = document.getElementById('search-input')?.value.toLowerCase().trim() || '';
    const genreFilter = document.getElementById('genre-filter')?.value || '';
    const ratingFilter = parseFloat(document.getElementById('rating-filter')?.value) || 0;
    const sortFilter = document.getElementById('sort-filter')?.value || 'default';

    let filtered = [...allGames];

    // Поиск по названию ИЛИ жанру
    if (searchText) {
        filtered = filtered.filter(g => 
            (g.title && g.title.toLowerCase().includes(searchText)) || 
            (g.genre && g.genre.toLowerCase().includes(searchText))
        );
    }
    // Фильтр по жанру
    if (genreFilter) {
        filtered = filtered.filter(g => g.genre === genreFilter);
    }
    // Фильтр по рейтингу
    if (ratingFilter > 0) {
        filtered = filtered.filter(g => parseFloat(g.rating) >= ratingFilter);
    }
    // Сортировка
    switch (sortFilter) {
        case 'rating-desc': filtered.sort((a, b) => parseFloat(b.rating) - parseFloat(a.rating)); break;
        case 'rating-asc': filtered.sort((a, b) => parseFloat(a.rating) - parseFloat(b.rating)); break;
        case 'title-asc': filtered.sort((a, b) => a.title.localeCompare(b.title)); break;
        case 'title-desc': filtered.sort((a, b) => b.title.localeCompare(a.title)); break;
    }

    const countEl = document.getElementById('results-count');
    if (countEl) countEl.textContent = `Найдено: ${filtered.length}`;

    renderGames(filtered);
}

document.addEventListener('DOMContentLoaded', function() {
    document.getElementById('search-input')?.addEventListener('input', applyFilters);
    document.getElementById('genre-filter')?.addEventListener('change', applyFilters);
    document.getElementById('rating-filter')?.addEventListener('input', applyFilters);
    document.getElementById('sort-filter')?.addEventListener('change', applyFilters);

    document.getElementById('reset-filters')?.addEventListener('click', function() {
        document.getElementById('search-input').value = "";
        document.getElementById('genre-filter').value = "";
        document.getElementById('rating-filter').value = "";
        document.getElementById('sort-filter').value = 'default';
        applyFilters();
    });
});

// ============================================
// ЛАБОРАТОРНАЯ №12: Бургер-меню и Скелетоны
// ============================================
document.addEventListener('DOMContentLoaded', () => {
    const burgerToggle = document.getElementById('burger-toggle');
    const navItems = document.querySelectorAll('.main-nav a, .main-nav button');

    if (burgerToggle) {
        navItems.forEach(item => {
            item.addEventListener('click', () => { burgerToggle.checked = false; });
        });
    }
});

function showSkeletons(count = 3) {
    const container = document.getElementById('games-container');
    if (!container) return;
    container.innerHTML = '';

    for (let i = 0; i < count; i++) {
        const skeleton = document.createElement('div');
        skeleton.className = 'skeleton-card';
        skeleton.innerHTML = `
            <div class="skeleton skeleton-image"></div>
            <div class="skeleton skeleton-title"></div>
            <div class="skeleton skeleton-text"></div>
            <div class="skeleton skeleton-text"></div>
        `;
        container.appendChild(skeleton);
    }
}