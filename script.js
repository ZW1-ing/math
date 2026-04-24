// 全局变量
let chart = null;
let scene, camera, renderer, controls, surface, gridHelper, infoPanel, arrowHelpers;
let raycaster = new THREE.Raycaster();
let mouse = new THREE.Vector2();
let intersects = [];
let axisTypes = { x: 'linear', y: 'linear' };
let functions = [{
    expression: 'x^2',
    color: 'rgb(255, 0, 0)'
}];
let domainMin = -10;
let domainMax = 10;

// 可视化函数
function visualizeFunction() {
    // 更新函数列表
    updateFunctionsList();
    
    // 更新定义域
    domainMin = parseFloat(document.getElementById('domainMin').value) || -10;
    domainMax = parseFloat(document.getElementById('domainMax').value) || 10;
    
    const errorMessage = document.getElementById('errorMessage');
    
    // 清空错误信息
    errorMessage.textContent = '';
    
    try {
        show2DVisualization();
    } catch (error) {
        errorMessage.textContent = '错误: ' + error.message;
    }
}

// 更新函数列表
function updateFunctionsList() {
    const functionInputs = document.querySelectorAll('.function-expression');
    functions = [];
    
    functionInputs.forEach((input, index) => {
        const expression = input.value.trim();
        if (expression) {
            functions.push({
                expression: expression,
                color: getFunctionColor(index)
            });
        }
    });
    
    // 确保至少有一个函数
    if (functions.length === 0) {
        functions.push({
            expression: 'x^2',
            color: 'rgb(255, 0, 0)'
        });
    }
}

// 获取函数颜色
function getFunctionColor(index) {
    const colors = [
        'rgb(255, 0, 0)',      // 红色
        'rgb(0, 128, 0)',      // 绿色
        'rgb(0, 0, 255)',      // 蓝色
        'rgb(255, 255, 0)',    // 黄色
        'rgb(255, 0, 255)',    // 洋红色
        'rgb(0, 255, 255)',    // 青色
        'rgb(128, 0, 0)',      // 深红色
        'rgb(0, 128, 128)',    // 蓝绿色
        'rgb(128, 0, 128)',    // 紫色
        'rgb(128, 128, 0)'     // 橄榄色
    ];
    return colors[index % colors.length];
}

// 重置视图
function resetView() {
    if (chart) {
        chart.destroy();
        chart = null;
    }
    // 重置定义域
    document.getElementById('domainMin').value = -10;
    document.getElementById('domainMax').value = 10;
    domainMin = -10;
    domainMax = 10;
    // 重置函数列表
    const functionList = document.getElementById('functionList');
    functionList.innerHTML = `
        <div class="function-item">
            <div class="function-header">
                <span>函数 1</span>
                <button class="remove-function" onclick="removeFunction(0)">&times;</button>
            </div>
            <div class="function-input">
                <label>y1 =</label>
                <input type="text" class="function-expression" value="x^2" data-index="0">
            </div>
        </div>
    `;
    // 重新绘制函数
    visualizeFunction();
}

// 切换网格
function toggleGrid() {
    if (chart) {
        const gridEnabled = chart.options.scales.x.grid.display;
        chart.options.scales.x.grid.display = !gridEnabled;
        chart.options.scales.y.grid.display = !gridEnabled;
        chart.update();
    }
}

// 设置坐标轴类型
function setAxisType(axis, type) {
    axisTypes[axis] = type;
    
    // 更新按钮状态
    const buttons = document.querySelectorAll(`.axis-buttons:nth-child(${axis === 'x' ? 2 : 4}) button`);
    buttons.forEach(button => {
        button.classList.remove('active');
        if (button.textContent === (type === 'linear' ? '线性' : '对数')) {
            button.classList.add('active');
        }
    });
    
    // 重新绘制函数
    if (chart) {
        chart.destroy();
        chart = null;
        visualizeFunction();
    }
}

// 添加新函数
function addFunction() {
    const functionList = document.getElementById('functionList');
    const functionCount = functionList.children.length + 1;
    
    // 创建新函数项
    const functionItem = document.createElement('div');
    functionItem.className = 'function-item';
    functionItem.innerHTML = `
        <div class="function-header">
            <span>函数 ${functionCount}</span>
            <button class="remove-function" onclick="removeFunction(${functionCount - 1})">&times;</button>
        </div>
        <div class="function-input">
            <label>y${functionCount} =</label>
            <input type="text" class="function-expression" placeholder="x^2" data-index="${functionCount - 1}">
        </div>
    `;
    
    // 添加到函数列表
    functionList.appendChild(functionItem);
}

// 删除函数
function removeFunction(index) {
    const functionList = document.getElementById('functionList');
    const functionItems = functionList.children;
    
    // 确保至少保留一个函数
    if (functionItems.length > 1) {
        functionList.removeChild(functionItems[index]);
        
        // 更新剩余函数的索引和标签
        updateFunctionIndices();
    }
}

// 更新函数索引
function updateFunctionIndices() {
    const functionItems = document.querySelectorAll('.function-item');
    functionItems.forEach((item, index) => {
        // 更新标题
        const headerSpan = item.querySelector('.function-header span');
        headerSpan.textContent = `函数 ${index + 1}`;
        
        // 更新标签
        const label = item.querySelector('.function-input label');
        label.textContent = `y${index + 1} =`;
        
        // 更新输入框的data-index
        const input = item.querySelector('.function-expression');
        input.setAttribute('data-index', index);
        
        // 更新删除按钮的onclick
        const removeButton = item.querySelector('.remove-function');
        removeButton.setAttribute('onclick', `removeFunction(${index})`);
    });
}

// 生成随机颜色
function getRandomColor() {
    const colors = [
        'rgb(255, 0, 0)',
        'rgb(0, 255, 0)',
        'rgb(0, 0, 255)',
        'rgb(255, 255, 0)',
        'rgb(255, 0, 255)',
        'rgb(0, 255, 255)',
        'rgb(128, 0, 0)',
        'rgb(0, 128, 0)',
        'rgb(0, 0, 128)'
    ];
    return colors[Math.floor(Math.random() * colors.length)];
}

// 2D可视化
function show2DVisualization() {
    // 显示2D容器，隐藏3D容器
    const chartContainer = document.getElementById('chartContainer');
    chartContainer.style.display = 'block';
    document.getElementById('threeContainer').style.display = 'none';
    
    // 清空容器
    chartContainer.innerHTML = '';
    
    // 创建canvas元素
    const canvas = document.createElement('canvas');
    chartContainer.appendChild(canvas);
    
    // 销毁旧图表
    if (chart) {
        chart.destroy();
    }
    
    // 计算以原点为中心的范围
    const xRange = Math.max(Math.abs(domainMin), Math.abs(domainMax));
    const xMin = -xRange;
    const xMax = xRange;
    
    // 生成X值（以原点为中心）
    const xValues = [];
    const step = (xMax - xMin) / 200;
    for (let x = xMin; x <= xMax; x += step) {
        xValues.push(parseFloat(x.toFixed(2)));
    }
    
    // 准备数据集
    const datasets = [];
    for (let i = 0; i < functions.length; i++) {
        const func = functions[i];
        // 临时保存原始定义域
        const originalMin = domainMin;
        const originalMax = domainMax;
        
        // 设置为以原点为中心的定义域
        domainMin = xMin;
        domainMax = xMax;
        
        const data = generate2DData(func.expression);
        datasets.push({
            label: `y${i+1} = ${func.expression}`,
            data: data.y,
            borderColor: func.color,
            backgroundColor: func.color.replace('rgb', 'rgba').replace(')', ', 0.1)'),
            tension: 0.4,
            fill: false,
            borderWidth: 2,
            pointRadius: 0,
            pointHoverRadius: 5
        });
        
        // 恢复原始定义域
        domainMin = originalMin;
        domainMax = originalMax;
    }
    
    // 创建新图表
    const ctx = canvas.getContext('2d');
    chart = new Chart(ctx, {
        type: 'line',
        data: {
            labels: xValues,
            datasets: datasets
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            interaction: {
                mode: 'index',
                intersect: false,
                axis: 'x'
            },
            plugins: {
                tooltip: {
                    enabled: true,
                    backgroundColor: 'rgba(0, 0, 0, 0.8)',
                    titleColor: 'white',
                    bodyColor: 'white',
                    borderColor: 'rgba(249, 168, 37, 0.5)',
                    borderWidth: 1,
                    padding: 10,
                    displayColors: true,
                    callbacks: {
                        label: function(context) {
                            return `${context.dataset.label}: ${context.parsed.y.toFixed(4)}`;
                        },
                        title: function(context) {
                            return `x = ${context[0].parsed.x.toFixed(2)}`;
                        }
                    }
                },
                legend: {
                    display: true,
                    position: 'top',
                    labels: {
                        color: '#333',
                        font: {
                            family: 'Arial',
                            size: 12
                        }
                    }
                }
            },
            scales: {
                x: {
                    type: axisTypes.x,
                    title: {
                        display: true,
                        text: `X轴 (${axisTypes.x === 'linear' ? '线性' : '对数'})`,
                        color: '#333',
                        font: {
                            family: 'Arial',
                            size: 12
                        }
                    },
                    grid: {
                        display: true,
                        color: 'rgba(0, 0, 0, 0.1)',
                        drawBorder: true,
                        borderColor: 'rgba(0, 0, 0, 0.2)'
                    },
                    ticks: {
                        color: '#666',
                        font: {
                            family: 'Arial',
                            size: 10
                        }
                    },
                    position: 'bottom',
                    min: xMin,
                    max: xMax
                },
                y: {
                    type: axisTypes.y,
                    title: {
                        display: true,
                        text: `Y轴 (${axisTypes.y === 'linear' ? '线性' : '对数'})`,
                        color: '#333',
                        font: {
                            family: 'Arial',
                            size: 12
                        }
                    },
                    grid: {
                        display: true,
                        color: 'rgba(0, 0, 0, 0.1)',
                        drawBorder: true,
                        borderColor: 'rgba(0, 0, 0, 0.2)'
                    },
                    ticks: {
                        color: '#666',
                        font: {
                            family: 'Arial',
                            size: 10
                        }
                    },
                    // 自动计算Y轴范围，确保原点在中心
                    afterDataLimits: function(axis) {
                        const maxAbsValue = Math.max(Math.abs(axis.min), Math.abs(axis.max));
                        axis.min = -maxAbsValue;
                        axis.max = maxAbsValue;
                    }
                }
            }
        }
    });
    
    // 添加鼠标移动事件，显示实时坐标
    canvas.addEventListener('mousemove', function(e) {
        const point = chart.getElementsAtEventForMode(e, 'nearest', { intersect: false }, true);
        if (point.length > 0) {
            const index = point[0].index;
            const xValue = chart.data.labels[index];
            const yValue = chart.data.datasets[0].data[index];
            document.getElementById('coordinateInfo').textContent = `(${xValue.toFixed(2)}, ${yValue.toFixed(2)})`;
        }
    });
}

// 生成X值
function generateXValues() {
    const xValues = [];
    const step = (domainMax - domainMin) / 200;
    for (let x = domainMin; x <= domainMax; x += step) {
        xValues.push(parseFloat(x.toFixed(2)));
    }
    return xValues;
}

// 生成2D数据点
function generate2DData(functionExpr) {
    const y = [];
    
    // 替换函数表达式中的常见数学函数
    let expr = functionExpr
        .replace(/sin/g, 'Math.sin')
        .replace(/cos/g, 'Math.cos')
        .replace(/tan/g, 'Math.tan')
        .replace(/sqrt/g, 'Math.sqrt')
        .replace(/exp/g, 'Math.exp')
        .replace(/log/g, 'Math.log')
        .replace(/\^/g, '**');
    
    // 生成x值范围
    const step = (domainMax - domainMin) / 200;
    for (let x = domainMin; x <= domainMax; x += step) {
        // 计算y值
        try {
            const result = eval(`(x) => ${expr}`)(x);
            if (isFinite(result)) {
                y.push(result);
            } else {
                y.push(null);
            }
        } catch {
            y.push(null);
        }
    }
    
    return { y };
}

// 3D可视化
function show3DVisualization(functionExpr) {
    // 显示3D容器，隐藏2D容器
    document.getElementById('chartContainer').style.display = 'none';
    document.getElementById('threeContainer').style.display = 'block';
    
    // 初始化Three.js场景
    initThreeScene();
    
    // 生成3D表面
    createSurface(functionExpr);
    
    // 开始渲染
    animate();
}

// 函数求值
function evaluateFunction(type) {
    // 更新函数列表
    updateFunctionsList();
    
    const resultDiv = document.getElementById('evaluationResult');
    
    if (functions.length === 0) {
        resultDiv.textContent = '请先添加至少一个函数';
        return;
    }
    
    if (type === 'x') {
        // 输入x值计算y值
        const xInput = document.getElementById('xInput');
        const xValue = parseFloat(xInput.value);
        
        if (isNaN(xValue)) {
            resultDiv.textContent = '请输入有效的x值';
            return;
        }
        
        let results = [];
        for (let i = 0; i < functions.length; i++) {
            const func = functions[i];
            try {
                // 替换函数表达式中的常见数学函数
                let expr = func.expression
                    .replace(/sin/g, 'Math.sin')
                    .replace(/cos/g, 'Math.cos')
                    .replace(/tan/g, 'Math.tan')
                    .replace(/sqrt/g, 'Math.sqrt')
                    .replace(/exp/g, 'Math.exp')
                    .replace(/log/g, 'Math.log')
                    .replace(/\^/g, '**');
                
                const yValue = eval(`(x) => ${expr}`)(xValue);
                if (isFinite(yValue)) {
                    results.push(`y${i+1} = ${yValue.toFixed(4)}`);
                } else {
                    results.push(`y${i+1} = 未定义`);
                }
            } catch (error) {
                results.push(`y${i+1} = 计算错误`);
            }
        }
        
        resultDiv.innerHTML = `当x = ${xValue}时:<br>${results.join('<br>')}`;
    } else if (type === 'y') {
        // 输入y值计算x值
        const yInput = document.getElementById('yInput');
        const yValue = parseFloat(yInput.value);
        
        if (isNaN(yValue)) {
            resultDiv.textContent = '请输入有效的y值';
            return;
        }
        
        let results = [];
        for (let i = 0; i < functions.length; i++) {
            const func = functions[i];
            try {
                // 对于简单函数，尝试求解x
                const solutions = solveForX(func.expression, yValue);
                if (solutions.length > 0) {
                    results.push(`y${i+1} = ${yValue} 时, x = ${solutions.map(s => s.toFixed(4)).join(', ')}`);
                } else {
                    results.push(`y${i+1} = ${yValue} 时, 无实数解`);
                }
            } catch (error) {
                results.push(`y${i+1} = ${yValue} 时, 无法求解`);
            }
        }
        
        resultDiv.innerHTML = `当y = ${yValue}时:<br>${results.join('<br>')}`;
    }
}

// 求解x值（仅支持简单函数）
function solveForX(expression, yValue) {
    // 简化表达式，移除空格
    const expr = expression.replace(/\s/g, '');
    
    // 处理常见函数
    if (expr === 'x^2') {
        // y = x^2
        if (yValue < 0) {
            return [];
        }
        return [Math.sqrt(yValue), -Math.sqrt(yValue)];
    } else if (expr === 'x^3') {
        // y = x^3
        return [Math.cbrt(yValue)];
    } else if (expr === 'sin(x)') {
        // y = sin(x)
        if (Math.abs(yValue) > 1) {
            return [];
        }
        const principal = Math.asin(yValue);
        return [principal, Math.PI - principal];
    } else if (expr === 'cos(x)') {
        // y = cos(x)
        if (Math.abs(yValue) > 1) {
            return [];
        }
        const principal = Math.acos(yValue);
        return [principal, 2 * Math.PI - principal];
    } else if (expr === 'x') {
        // y = x
        return [yValue];
    } else if (expr === '2*x') {
        // y = 2x
        return [yValue / 2];
    } else if (expr === 'x+1') {
        // y = x + 1
        return [yValue - 1];
    } else if (expr === 'x-1') {
        // y = x - 1
        return [yValue + 1];
    } else if (expr === '1/x') {
        // y = 1/x
        if (yValue === 0) {
            return [];
        }
        return [1 / yValue];
    }
    
    // 对于其他函数，尝试使用数值方法
    // 这里使用简单的二分法求解
    const solutions = [];
    const step = 0.1;
    const maxRange = 100;
    
    // 替换函数表达式中的常见数学函数
    let evalExpr = expression
        .replace(/sin/g, 'Math.sin')
        .replace(/cos/g, 'Math.cos')
        .replace(/tan/g, 'Math.tan')
        .replace(/sqrt/g, 'Math.sqrt')
        .replace(/exp/g, 'Math.exp')
        .replace(/log/g, 'Math.log')
        .replace(/\^/g, '**');
    
    for (let x = -maxRange; x <= maxRange; x += step) {
        const x1 = x;
        const x2 = x + step;
        const y1 = eval(`(x) => ${evalExpr}`)(x1);
        const y2 = eval(`(x) => ${evalExpr}`)(x2);
        
        // 检查是否有根
        if ((y1 - yValue) * (y2 - yValue) <= 0) {
            // 使用线性插值近似根
            const xRoot = x1 - (y1 - yValue) * (x2 - x1) / (y2 - y1);
            solutions.push(xRoot);
        }
    }
    
    // 去重并排序
    const uniqueSolutions = [...new Set(solutions.map(s => parseFloat(s.toFixed(4))))].sort((a, b) => a - b);
    return uniqueSolutions;
}

// 页面加载完成后自动显示默认函数
window.onload = function() {
    visualizeFunction();
};

// 初始化Three.js场景
function initThreeScene() {
    // 如果场景已经存在，销毁它
    if (renderer) {
        renderer.dispose();
        if (surface) {
            scene.remove(surface);
        }
        if (gridHelper) {
            scene.remove(gridHelper);
        }
        if (arrowHelpers) {
            arrowHelpers.forEach(arrow => scene.remove(arrow));
        }
    }
    
    // 创建场景
    scene = new THREE.Scene();
    scene.background = new THREE.Color(0xf8f9fa);
    
    // 创建相机
    const container = document.getElementById('threeContainer');
    camera = new THREE.PerspectiveCamera(75, container.clientWidth / container.clientHeight, 0.1, 1000);
    camera.position.set(10, 10, 10);
    
    // 创建渲染器
    renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.setPixelRatio(window.devicePixelRatio);
    
    // 清空容器并添加渲染器
    container.innerHTML = '';
    container.appendChild(renderer.domElement);
    
    // 添加轨道控制器
    controls = new THREE.OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;
    controls.enablePan = true;
    controls.enableZoom = true;
    
    // 添加灯光
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
    scene.add(ambientLight);
    
    const directionalLight = new THREE.DirectionalLight(0xffffff, 1.0);
    directionalLight.position.set(2, 3, 4);
    scene.add(directionalLight);
    
    const directionalLight2 = new THREE.DirectionalLight(0xffffff, 0.5);
    directionalLight2.position.set(-4, -2, -3);
    scene.add(directionalLight2);
    
    // 添加带有箭头的坐标轴
    addArrowAxes();
    
    // 添加网格辅助线
    gridHelper = new THREE.GridHelper(20, 20, 0x888888, 0xe0e0e0);
    scene.add(gridHelper);
    
    // 添加坐标标签
    addAxisLabels();
    
    // 添加信息面板
    addInfoPanel();
}

// 创建3D表面
function createSurface(functionExpr) {
    // 替换函数表达式中的常见数学函数
    let expr = functionExpr
        .replace(/sin/g, 'Math.sin')
        .replace(/cos/g, 'Math.cos')
        .replace(/tan/g, 'Math.tan')
        .replace(/sqrt/g, 'Math.sqrt')
        .replace(/exp/g, 'Math.exp')
        .replace(/log/g, 'Math.log')
        .replace(/\^/g, '**');
    
    // 生成网格
    const size = 10;
    const segments = 70;
    const geometry = new THREE.PlaneGeometry(size * 2, size * 2, segments, segments);
    
    // 检查几何体是否有顶点属性
    if (geometry.attributes && geometry.attributes.position) {
        const positions = geometry.attributes.position.array;
        for (let i = 0; i < positions.length; i += 3) {
            const x = positions[i];
            const y = positions[i + 1];
            try {
                const result = eval(`(x, y) => ${expr}`)(x, y);
                if (isFinite(result)) {
                    positions[i + 2] = result;
                } else {
                    positions[i + 2] = 0;
                }
            } catch {
                positions[i + 2] = 0;
            }
        }
        geometry.attributes.position.needsUpdate = true;
        geometry.computeVertexNormals();
    } else if (geometry.vertices) {
        // 旧版Three.js API
        for (let i = 0; i < geometry.vertices.length; i++) {
            const vertex = geometry.vertices[i];
            try {
                const result = eval(`(x, y) => ${expr}`)(vertex.x, vertex.y);
                if (isFinite(result)) {
                    vertex.z = result;
                } else {
                    vertex.z = 0;
                }
            } catch {
                vertex.z = 0;
            }
        }
        geometry.computeFaceNormals();
        geometry.computeVertexNormals();
    }
    
    // 创建材质
    const material = new THREE.MeshPhongMaterial({
        color: 0x3498db,
        side: THREE.DoubleSide,
        wireframe: false,
        shininess: 30,
        specular: 0x444444,
        transparent: true,
        opacity: 0.8
    });
    
    // 创建表面并添加到场景
    surface = new THREE.Mesh(geometry, material);
    scene.add(surface);
}

// 添加带有箭头的坐标轴
function addArrowAxes() {
    arrowHelpers = [];
    
    // 坐标轴长度
    const axisLength = 6;
    
    // X轴 - 红色
    const xDir = new THREE.Vector3(1, 0, 0);
    const xOrigin = new THREE.Vector3(0, 0, 0);
    const xArrow = new THREE.ArrowHelper(xDir, xOrigin, axisLength, 0xff0000, 0.5, 0.2);
    scene.add(xArrow);
    arrowHelpers.push(xArrow);
    
    // Y轴 - 绿色
    const yDir = new THREE.Vector3(0, 1, 0);
    const yOrigin = new THREE.Vector3(0, 0, 0);
    const yArrow = new THREE.ArrowHelper(yDir, yOrigin, axisLength, 0x00ff00, 0.5, 0.2);
    scene.add(yArrow);
    arrowHelpers.push(yArrow);
    
    // Z轴 - 蓝色
    const zDir = new THREE.Vector3(0, 0, 1);
    const zOrigin = new THREE.Vector3(0, 0, 0);
    const zArrow = new THREE.ArrowHelper(zDir, zOrigin, axisLength, 0x0000ff, 0.5, 0.2);
    scene.add(zArrow);
    arrowHelpers.push(zArrow);
}

// 添加坐标轴标签
function addAxisLabels() {
    // 创建标签材质
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 64;
    const context = canvas.getContext('2d');
    context.font = '24px Arial';
    context.fillStyle = '#000000';
    
    // X轴标签
    context.clearRect(0, 0, canvas.width, canvas.height);
    context.fillText('X', 128, 40);
    const textureX = new THREE.CanvasTexture(canvas);
    const materialX = new THREE.SpriteMaterial({ map: textureX });
    const spriteX = new THREE.Sprite(materialX);
    spriteX.position.set(6, 0, 0);
    spriteX.scale.set(2, 0.5, 1);
    scene.add(spriteX);
    
    // Y轴标签
    context.clearRect(0, 0, canvas.width, canvas.height);
    context.fillText('Y', 128, 40);
    const textureY = new THREE.CanvasTexture(canvas);
    const materialY = new THREE.SpriteMaterial({ map: textureY });
    const spriteY = new THREE.Sprite(materialY);
    spriteY.position.set(0, 6, 0);
    spriteY.scale.set(2, 0.5, 1);
    scene.add(spriteY);
    
    // Z轴标签
    context.clearRect(0, 0, canvas.width, canvas.height);
    context.fillText('Z', 128, 40);
    const textureZ = new THREE.CanvasTexture(canvas);
    const materialZ = new THREE.SpriteMaterial({ map: textureZ });
    const spriteZ = new THREE.Sprite(materialZ);
    spriteZ.position.set(0, 0, 6);
    spriteZ.scale.set(2, 0.5, 1);
    scene.add(spriteZ);
}

// 添加信息面板
function addInfoPanel() {
    // 创建信息面板元素
    if (!infoPanel) {
        infoPanel = document.createElement('div');
        infoPanel.style.position = 'absolute';
        infoPanel.style.top = '10px';
        infoPanel.style.left = '10px';
        infoPanel.style.backgroundColor = 'rgba(255, 255, 255, 0.8)';
        infoPanel.style.padding = '10px';
        infoPanel.style.borderRadius = '5px';
        infoPanel.style.fontFamily = 'Arial';
        infoPanel.style.fontSize = '12px';
        infoPanel.style.zIndex = '100';
        document.getElementById('threeContainer').appendChild(infoPanel);
    }
    
    // 更新信息面板内容
    infoPanel.innerHTML = `
        <strong>3D函数可视化</strong><br>
        鼠标操作:<br>
        - 左键拖动: 旋转视角<br>
        - 滚轮: 缩放<br>
        - 右键拖动: 平移视图
    `;
}

// 鼠标移动事件处理
function onMouseMove(event) {
    if (!renderer || !surface || !infoPanel) return;
    
    // 计算鼠标在标准化设备坐标中的位置
    const container = document.getElementById('threeContainer');
    if (!container) return;
    
    const rect = container.getBoundingClientRect();
    mouse.x = ((event.clientX - rect.left) / container.clientWidth) * 2 - 1;
    mouse.y = -((event.clientY - rect.top) / container.clientHeight) * 2 + 1;
    
    // 更新射线
    raycaster.setFromCamera(mouse, camera);
    
    // 计算与表面的交点
    try {
        intersects = raycaster.intersectObject(surface);
        
        // 更新信息面板
        if (intersects.length > 0) {
            const point = intersects[0].point;
            infoPanel.innerHTML = `
                <strong>3D函数可视化</strong><br>
                鼠标位置: (${point.x.toFixed(2)}, ${point.y.toFixed(2)}, ${point.z.toFixed(2)})<br>
                函数值: z = ${point.z.toFixed(4)}<br>
                鼠标操作:<br>
                - 左键拖动: 旋转视角<br>
                - 滚轮: 缩放<br>
                - 右键拖动: 平移视图
            `;
        }
    } catch (error) {
        console.error('鼠标交互错误:', error);
    }
}

// 动画循环
function animate() {
    requestAnimationFrame(animate);
    controls.update();
    renderer.render(scene, camera);
}

// 窗口大小调整
window.addEventListener('resize', function() {
    if (renderer) {
        const container = document.getElementById('threeContainer');
        renderer.setSize(container.clientWidth, container.clientHeight);
        camera.aspect = container.clientWidth / container.clientHeight;
        camera.updateProjectionMatrix();
    }
});

// 添加鼠标移动事件监听
window.addEventListener('mousemove', onMouseMove);