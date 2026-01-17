import { useEffect, useState, flushSync } from "react"; // 补充导入flushSync

function EventLoopDemo() {
  // 定义count状态，初始值0
  const [count, setCount] = useState(0);
  // 定义secondState状态，初始值0
  const [secondState, setSecondState] = useState(0);

  // 组件每次渲染（状态更新）时执行，打印当前count快照值
  console.log("组件渲染中，count值：", count);

  // 副作用钩子：依赖count变化触发，仅count改变时执行回调
  // 🌟 React 18 默认并发模式：useEffect内的setState默认低优先级（过渡更新）
  useEffect(() => {
    console.log("useEffect 执行");
    // count为1时更新secondState，触发第二次渲染（默认低优先级）
    if (count === 1) {
      // 【可选】使用flushSync可强制同步更新（最高优先级），注释打开即可测试：
      // flushSync(() => {
      //   setSecondState(1); // 强制立即渲染，插队到微任务前
      // });
      setSecondState(1); // React 18默认低优先级，滞后到宏任务后渲染
    }
  }, [count]);

  // 按钮点击回调：整体属于浏览器宏任务
  const handleClick = () => {
    // -------------------------- 同步代码阶段开始 --------------------------
    // 同步代码：立即执行，无延迟
    console.log("===== 同步任务开始 =====");
    console.log("同步任务执行");

    // 创建setTimeout宏任务（延迟0ms）：仅入队，不立即执行，优先级低于微任务
    setTimeout(() => {
      console.log("===== 宏任务执行 =====");
    }, 0);

    // 触发count更新（同步阶段）：React 18标记为高优先级，加入当前微任务批次
    setCount(1);

    // 创建Promise微任务：仅入队，不立即执行，优先级高于宏任务
    Promise.resolve().then(() => {
      console.log("===== 微任务执行 =====");
    });

    // 同步代码执行完毕
    console.log("===== 同步任务结束 =====");
    // -------------------------- 同步代码阶段结束 --------------------------

    // -------------------------- 阶段2：执行「当前微任务批次」（同步代码后自动触发） --------------------------
    // 1. 先执行React内部高优先级微任务（count更新）→ 第一次渲染
    // 2. 执行useEffect回调 → 触发setSecondState(1)（React 18默认低优先级更新）
    // 3. 执行你的业务微任务（Promise.then）
    // ----------------------------------------------------------------------

    // -------------------------- 阶段3：执行宏任务队列（setTimeout回调） --------------------------
    // 1. 执行setTimeout宏任务 → 打印「宏任务执行」
    // ----------------------------------------------------------------------

    // -------------------------- 阶段4：执行React低优先级更新微任务（secondState更新） --------------------------
    // 🌟 React 18特性：低优先级更新需等微/宏任务执行完才处理 → 第二次渲染
    // 若使用flushSync，此阶段会消失，第二次渲染会插队到阶段2的步骤2后、步骤3前
    // 1. React处理setSecondState(1) → 第二次渲染
    // ----------------------------------------------------------------------
  };

  // 渲染按钮，点击触发handleClick宏任务
  return <button onClick={handleClick}>点击测试</button>;
}

export default EventLoopDemo;
