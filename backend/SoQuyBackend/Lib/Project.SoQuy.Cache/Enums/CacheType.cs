namespace Project.SoQuy.Cache.Enums
{
    public enum CacheType
    {
        /// <summary>
        /// Memory server
        /// </summary>
        Memory = 1,

        /// <summary>
        /// redis
        /// </summary>
        Redis = 2,

        /// <summary>
        /// Both memory, redis
        /// </summary>
        Both = 3
    }
}
